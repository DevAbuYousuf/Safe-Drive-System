
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { createHash, randomBytes, randomUUID } from "node:crypto";


import User from "../users/user.model.js";
import RefreshToken from "./refresh-token.model.js";

import { AppError } from "../../utils/app-error.js";
import { env } from "../../config/env.js";
import type {
  RegisterInput,
  LoginInput,
  RefreshTokenInput,
} from "./auth.validation.js";
import mongoose from "mongoose";

// Generate SHA-256 hash of refresh token
const hashRefreshToken = (token: string): string => {
  return createHash("sha256").update(token).digest("hex");
};

// Register user
export const registerUser = async (input: RegisterInput) => {
  const existingUser = await User.findOne({
    $or: [
      { email: input.email },
      { phone: input.phone },
    ],
  });

  if (existingUser) {
    throw new AppError(
      "Email or phone number already registered",
      409
    );
  }

  const passwordHash = await bcrypt.hash(input.password, 12);

  const user = await User.create({
    name: input.name,
    email: input.email,
    phone: input.phone,
    passwordHash,
    bloodGroup: input.bloodGroup,
  });

  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    phone: user.phone,
    bloodGroup: user.bloodGroup,
    role: user.role,
    createdAt: user.createdAt,
  };
};

// Login user
export const loginUser = async (input: LoginInput) => {
  // 1. Find user
  const user = await User.findOne({
    email: input.email,
  }).select("+passwordHash");

  if (!user) {
    throw new AppError("Invalid email or password", 401);
  }

  // 2. Verify password
  const isPasswordValid = await bcrypt.compare(
    input.password,
    user.passwordHash
  );

  if (!isPasswordValid) {
    throw new AppError("Invalid email or password", 401);
  }

  // 3. Check account status
  if (!user.isActive) {
    throw new AppError("Your account is inactive", 403);
  }

  // 4. Generate access token
  const accessToken = jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
    },
    env.JWT_ACCESS_SECRET,
    {
      expiresIn: "15m",
      algorithm: "HS256",
    }
  );

  // 5. Generate secure random refresh token
  const refreshToken = randomBytes(64).toString("base64url");

  // 6. Hash refresh token before database storage
  const tokenHash = hashRefreshToken(refreshToken);

  // 7. Set refresh token expiration (14 days)
const REFRESH_TOKEN_DAYS = 14;

const expiresAt = new Date(
  Date.now() + REFRESH_TOKEN_DAYS * 24 * 60 * 60 * 1000
);

  // 8. Create a new token family
  const familyId = randomUUID();

  // 9. Store only the hashed token
  await RefreshToken.create({
    userId: user._id,
    tokenHash,
    familyId,
    expiresAt,
  });

  // 10. Return login information
  return {
    accessToken,
    refreshToken,
    expiresIn: 900,
    refreshTokenExpiresIn: REFRESH_TOKEN_DAYS * 24 * 60 * 60,
    user: {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      bloodGroup: user.bloodGroup,
    },
  };
};

export const refreshAccessToken = async (
  input: RefreshTokenInput
) => {
  // 1. Hash received refresh token
  const tokenHash = hashRefreshToken(input.refreshToken);

  // 2. Find stored token
  const storedToken = await RefreshToken.findOne({
    tokenHash,
  }).select("+tokenHash");

  if (!storedToken) {
    throw new AppError("Invalid refresh token", 401);
  }

  // 3. Detect previously revoked token
  if (storedToken.revokedAt) {
    await RefreshToken.updateMany(
      {
        familyId: storedToken.familyId,
        revokedAt: null,
      },
      {
        $set: { revokedAt: new Date() },
      }
    );

    throw new AppError(
      "Refresh token reuse detected. Session family revoked",
      401
    );
  }

  // 4. Check expiration
  if (storedToken.expiresAt.getTime() <= Date.now()) {
    throw new AppError("Refresh token expired", 401);
  }

  // 5. Find active user
  const user = await User.findById(storedToken.userId);

  if (!user || !user.isActive) {
    throw new AppError("User account unavailable", 401);
  }

  // 6. Generate access token
  const accessToken = jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
    },
    env.JWT_ACCESS_SECRET,
    {
      expiresIn: "15m",
      algorithm: "HS256",
    }
  );

  // 7. Generate new refresh token
  const newRefreshToken = randomBytes(64).toString("base64url");
  const newTokenHash = hashRefreshToken(newRefreshToken);

  const newExpiresAt = new Date(
    Date.now() + 14 * 24 * 60 * 60 * 1000
  );

  // 8. Start MongoDB transaction
  const session = await mongoose.startSession();

  let transactionFailed = false;
  let transactionError: unknown;

  try {
    await session.withTransaction(async () => {
      // Atomically revoke old token
      const revokedToken = await RefreshToken.findOneAndUpdate(
        {
          _id: storedToken._id,
          revokedAt: null,
          expiresAt: { $gt: new Date() },
        },
        {
          $set: {
            revokedAt: new Date(),
            replacedByTokenHash: newTokenHash,
          },
        },
        {
          new: true,
          session,
        }
      );

      if (!revokedToken) {
        throw new AppError(
          "Refresh token already used or revoked",
          401
        );
      }

      // Create replacement token
      await RefreshToken.create(
        [
          {
            userId: user._id,
            tokenHash: newTokenHash,
            familyId: storedToken.familyId,
            expiresAt: newExpiresAt,
          },
        ],
        { session }
      );
    });
  } catch (error: unknown) {
    transactionFailed = true;
    transactionError = error;
  } finally {
    await session.endSession();
  }

  // 9. Check whether another concurrent request used the token
  if (transactionFailed) {
    const latestToken = await RefreshToken.findOne({
      tokenHash,
    }).select("+tokenHash");

    if (latestToken?.revokedAt) {
      // Revoke every remaining active token in this family
      await RefreshToken.updateMany(
        {
          familyId: latestToken.familyId,
          revokedAt: null,
        },
        {
          $set: { revokedAt: new Date() },
        }
      );

      throw new AppError(
        "Refresh token reuse detected. Session family revoked",
        401
      );
    }

    throw transactionError;
  }

  // 10. Return new tokens
  return {
    accessToken,
    refreshToken: newRefreshToken,
    expiresIn: 900,
    refreshTokenExpiresIn: 14 * 24 * 60 * 60,
  };
};


export const logoutUser = async (
  input: RefreshTokenInput
) => {
  // 1. Hash the received refresh token
  const tokenHash = hashRefreshToken(input.refreshToken);

  // 2. Revoke the active refresh token
  const revokedToken = await RefreshToken.findOneAndUpdate(
    {
      tokenHash,
      revokedAt: null,
    },
    {
      $set: {
        revokedAt: new Date(),
      },
    },
    {
      new: true,
    }
  );

  // 3. Check whether token was revoked
  if (!revokedToken) {
    throw new AppError(
      "Invalid or already revoked refresh token",
      401
    );
  }

  // 4. Return success
  return {
    loggedOut: true,
  };
};



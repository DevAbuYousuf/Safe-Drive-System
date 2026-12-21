
import bcrypt from "bcryptjs";
import User from "../users/user.model.js";
import type { RegisterInput } from "./auth.validation.js";
import { AppError } from "../../utils/app-error.js";
import jwt from "jsonwebtoken";
import { env } from "../../config/env.js";
import type { LoginInput } from "./auth.validation.js";

export const registerUser = async (input: RegisterInput) => {
  // 1. Check existing email or phone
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

  // 2. Hash password
  const passwordHash = await bcrypt.hash(input.password, 12);

  // 3. Create user in MongoDB
  const user = await User.create({
    name: input.name,
    email: input.email,
    phone: input.phone,
    passwordHash,
    bloodGroup: input.bloodGroup,
  });

  // 4. Return safe user information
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

export const loginUser = async (input: LoginInput) => {
  // 1. Find user by email
  const user = await User.findOne({
    email: input.email,
  }).select("+passwordHash");

  if (!user) {
    throw new AppError("Invalid email or password", 401);
  }

  // 2. Check password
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

  // 4. Generate JWT access token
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

  // 5. Return safe login data
  return {
    accessToken,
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


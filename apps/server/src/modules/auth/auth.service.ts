
import bcrypt from "bcryptjs";
import User from "../users/user.model.js";
import type { RegisterInput } from "./auth.validation.js";
import { AppError } from "../../utils/app-error.js";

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

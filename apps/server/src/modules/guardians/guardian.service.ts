import mongoose from "mongoose";

import Guardian from "./guardian.model.js";

import type {
  CreateGuardianInput,
  UpdateGuardianInput,
} from "./guardian.validation.js";

import { AppError } from "../../utils/app-error.js";

// 1. Add Guardian
export const createGuardian = async (
  userId: string,
  input: CreateGuardianInput
) => {
  const existingGuardian = await Guardian.findOne({
    userId,
    phone: input.phone,
  });

  if (existingGuardian) {
    throw new AppError(
      "This guardian phone number already exists",
      409
    );
  }

  // A new guardian must be verified before emergency use.
  // First guardian becomes primary automatically.
  const isPrimary =
    input.isPrimary ||
    !(await Guardian.exists({ userId, isActive: true }));

  if (isPrimary) {
    await Guardian.updateMany(
      { userId },
      { $set: { isPrimary: false } }
    );
  }

  const guardian = await Guardian.create({
    ...input,
    userId,
    isPrimary,
    isVerified: false,
    isActive: true,
  });

  return guardian;
};

// 2. Get All Guardians
export const getUserGuardians = async (userId: string) => {
  const guardians = await Guardian.find({
    userId,
    isActive: true,
  }).sort({
    isPrimary: -1,
    createdAt: 1,
  });

  return guardians;
};

// 3. Get Single Guardian
export const getGuardianById = async (
  userId: string,
  guardianId: string
) => {
  if (!mongoose.isValidObjectId(guardianId)) {
    throw new AppError("Invalid guardian ID", 400);
  }

  const guardian = await Guardian.findOne({
    _id: guardianId,
    userId,
    isActive: true,
  });

  if (!guardian) {
    throw new AppError("Guardian not found", 404);
  }

  return guardian;
};

// 4. Update Guardian
export const updateGuardian = async (
  userId: string,
  guardianId: string,
  input: UpdateGuardianInput
) => {
  if (!mongoose.isValidObjectId(guardianId)) {
    throw new AppError("Invalid guardian ID", 400);
  }

  const guardian = await Guardian.findOne({
    _id: guardianId,
    userId,
    isActive: true,
  });

  if (!guardian) {
    throw new AppError("Guardian not found", 404);
  }

  // If phone number changes, verification must be repeated.
  if (input.phone && input.phone !== guardian.phone) {
    const existingGuardian = await Guardian.findOne({
      userId,
      phone: input.phone,
      _id: { $ne: guardianId },
    });

    if (existingGuardian) {
      throw new AppError(
        "This guardian phone number already exists",
        409
      );
    }

    guardian.phone = input.phone;
    guardian.isVerified = false;
  }

  if (input.name !== undefined) {
    guardian.name = input.name;
  }

  if (input.relation !== undefined) {
    guardian.relation = input.relation;
  }

  if (input.notifyBySMS !== undefined) {
    guardian.notifyBySMS = input.notifyBySMS;
  }

  if (input.notifyByCall !== undefined) {
    guardian.notifyByCall = input.notifyByCall;
  }

  if (input.isPrimary === true) {
    await Guardian.updateMany(
      { userId },
      { $set: { isPrimary: false } }
    );

    guardian.isPrimary = true;
  }

  await guardian.save();

  return guardian;
};

// 5. Delete Guardian (Soft Delete)
export const deleteGuardian = async (
  userId: string,
  guardianId: string
) => {
  if (!mongoose.isValidObjectId(guardianId)) {
    throw new AppError("Invalid guardian ID", 400);
  }

  const guardian = await Guardian.findOne({
    _id: guardianId,
    userId,
    isActive: true,
  });

  if (!guardian) {
    throw new AppError("Guardian not found", 404);
  }

// Remember whether this guardian was primary
const wasPrimary = guardian.isPrimary;

guardian.isActive = false;
guardian.isPrimary = false;

await guardian.save();

// If deleted guardian was primary,
// promote another active guardian.
if (wasPrimary) {
  const anotherGuardian = await Guardian.findOne({
    userId,
    isActive: true,
  }).sort({ createdAt: 1 });

  if (anotherGuardian) {
    anotherGuardian.isPrimary = true;
    await anotherGuardian.save();
  }
}
  return {
    deleted: true,
  };
};
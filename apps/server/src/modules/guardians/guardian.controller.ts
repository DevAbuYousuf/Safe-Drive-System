import type {Response, NextFunction } from "express";

import {
  createGuardianSchema,
  updateGuardianSchema,
} from "./guardian.validation.js";

import {
  createGuardian,
  getUserGuardians,
  getGuardianById,
  updateGuardian,
  deleteGuardian,
} from "./guardian.service.js";

import type { AuthRequest } from "../auth/auth.middleware.js";

// 1. Create Guardian
export const createGuardianController = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const validation = createGuardianSchema.safeParse(req.body);

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: validation.error.flatten().fieldErrors,
      });
      return;
    }

    const guardian = await createGuardian(
      req.user!.id,
      validation.data
    );

    res.status(201).json({
      success: true,
      message: "Guardian created successfully",
      data: guardian,
    });
  } catch (error) {
    next(error);
  }
};

// 2. Get All Guardians
export const getGuardiansController = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const guardians = await getUserGuardians(req.user!.id);

    res.status(200).json({
      success: true,
      results: guardians.length,
      data: guardians,
    });
  } catch (error) {
    next(error);
  }
};

// 3. Get Single Guardian
export const getGuardianController = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const guardian = await getGuardianById(
      req.user!.id,
    typeof req.params.id === "string"
  ? req.params.id
  : ""
    );

    res.status(200).json({
      success: true,
      data: guardian,
    });
  } catch (error) {
    next(error);
  }
};

// 4. Update Guardian
export const updateGuardianController = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const validation = updateGuardianSchema.safeParse(req.body);

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: validation.error.flatten().fieldErrors,
      });
      return;
    }

    const guardian = await updateGuardian(
      req.user!.id,
      typeof req.params.id === "string"
  ? req.params.id
  : "",
      validation.data
    );

    res.status(200).json({
      success: true,
      message: "Guardian updated successfully",
      data: guardian,
    });
  } catch (error) {
    next(error);
  }
};

// 5. Delete Guardian
export const deleteGuardianController = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const result = await deleteGuardian(
      req.user!.id,
     typeof req.params.id === "string"
  ? req.params.id
  : ""
    );

    res.status(200).json({
      success: true,
      message: "Guardian deleted successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};
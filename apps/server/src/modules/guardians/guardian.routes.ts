
import { Router } from "express";

import {
  createGuardianController,
  getGuardiansController,
  getGuardianController,
  updateGuardianController,
  deleteGuardianController,
} from "./guardian.controller.js";

import { authenticate } from "../auth/auth.middleware.js";

const router = Router();

// All guardian routes require authentication
router.use(authenticate);

// Add a new guardian
router.post("/", createGuardianController);

// Get all guardians
router.get("/", getGuardiansController);

// Get a single guardian
router.get("/:id", getGuardianController);

// Update a guardian
router.patch("/:id", updateGuardianController);

// Delete a guardian
router.delete("/:id", deleteGuardianController);

export default router;

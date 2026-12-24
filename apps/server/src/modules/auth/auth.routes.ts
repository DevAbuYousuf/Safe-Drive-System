
import { Router } from "express";
import {
  registerController,
  loginController,
  getMeController,
  refreshTokenController,
  logoutController,
} from "./auth.controller.js";

import { authenticate } from "./auth.middleware.js";

const router = Router();

// Get authenticated user profile
router.get("/me", authenticate, getMeController);
// User Registration
router.post("/register", registerController);
// User Login
router.post("/login", loginController);

//refresh access token
router.post("/refresh", refreshTokenController);

// User Logout
router.post("/logout", logoutController);

export default router;

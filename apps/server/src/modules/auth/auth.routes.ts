
import { Router } from "express";
import {
  registerController,
  loginController,
} from "./auth.controller.js";

const router = Router();

// User Registration
router.post("/register", registerController);
// User Login
router.post("/login", loginController);

export default router;

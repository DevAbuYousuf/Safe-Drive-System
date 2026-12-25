
import express from "express";
import cors from "cors";
import helmet from "helmet";
import mongoose from "mongoose";
import authRoutes from "./modules/auth/auth.routes.js";

import { env } from "./config/env.js";
import { notFound } from "./middleware/not-found.js";
import { errorHandler } from "./middleware/error-handler.js";
import guardianRoutes from "./modules/guardians/guardian.routes.js";

const app = express();

app.use(helmet());

app.use(
  cors({
    origin: env.WEB_URL,
  })
);

app.use(express.json({ limit: "1mb" }));

app.get("/", (_req, res) => {
  res.json({
    success: true,
    message: "SafeDrive API is running",
  });
});

app.get("/api/health", (_req, res) => {
  const databaseConnected = mongoose.connection.readyState === 1;

  res.status(databaseConnected ? 200 : 503).json({
    success: databaseConnected,
    service: "SafeDrive Backend",
    status: databaseConnected ? "healthy" : "unhealthy",
    database: databaseConnected ? "connected" : "disconnected",
    timestamp: new Date().toISOString(),
  });
});
app.use("/api/auth", authRoutes);
app.use("/api/guardians", guardianRoutes);
app.use(notFound);
app.use(errorHandler);

export default app;

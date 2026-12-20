
import app from "./app.js";
import mongoose from "mongoose";
import { env } from "./config/env.js";
import { connectDatabase } from "./config/database.js";

const startServer = async (): Promise<void> => {
  try {
    await connectDatabase();

    const server = app.listen(env.PORT, () => {
      console.log(`SafeDrive API running on port ${env.PORT}`);
    });

    const shutdown = (signal: string): void => {
      console.log(`${signal} received. Shutting down SafeDrive...`);

      server.close(() => {
        void mongoose.disconnect()
          .then(() => {
            console.log("MongoDB disconnected.");
            process.exit(0);
          })
          .catch((error: unknown) => {
            console.error("Database shutdown error:", error);
            process.exit(1);
          });
      });
    };

    process.on("SIGINT", () => shutdown("SIGINT"));
    process.on("SIGTERM", () => shutdown("SIGTERM"));
  } catch (error) {
    console.error("Failed to start SafeDrive:", error);
    process.exit(1);
  }
};

void startServer();
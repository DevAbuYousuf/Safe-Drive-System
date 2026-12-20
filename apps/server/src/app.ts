
import express from "express";
import cors from "cors";
import helmet from "helmet";

const app = express();

app.use(helmet());
app.use(cors({
  origin: ["http://localhost:5173"],
}));
app.use(express.json({ limit: "1mb" }));

app.get("/", (_req, res) => {
  res.json({
    success: true,
    message: "SafeDrive API is running",
  });
});

app.get("/api/health", (_req, res) => {
  res.status(200).json({
    success: true,
    service: "SafeDrive Backend",
    status: "healthy",
    timestamp: new Date().toISOString(),
  });
});

export default app;

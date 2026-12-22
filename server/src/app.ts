import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";

import type { AppDatabase } from "./database/db.js";

import { OrganiserService } from
  "./services/organiser.service.js";

import { GeminiService } from
  "./services/gemini.service.js";

import { createOrganiserRouter } from
  "./routes/organiser.routes.js";

import { createAIRouter } from
  "./routes/ai.routes.js";

import { errorHandler } from
  "./middleware/error-handler.js";

export function createApp(
  db: AppDatabase,
  aiService = new GeminiService()
) {
  const app = express();

  app.disable("x-powered-by");

  app.use(helmet());

  app.use(cors({
    origin: process.env.CLIENT_URL ||
      "http://localhost:5173",
  }));

  app.use(express.json({ limit: "512kb" }));

  app.get("/api/health", (_req, res) => {
    res.status(200).json({
      status: "ok",
      application: "ActionFlow AI",
      version: "1.0.0",
      timestamp: new Date().toISOString(),
    });
  });

  const service = new OrganiserService(db);

  app.use("/api", createOrganiserRouter(service));

  app.use("/api/ai", createAIRouter(aiService));

  app.use((_req, res) => {
    res.status(404).json({
      success: false,
      message: "Endpoint not found",
    });
  });

  app.use(errorHandler);

  return app;
}

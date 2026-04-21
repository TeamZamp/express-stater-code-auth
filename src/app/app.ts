import express from "express";
import type { Application } from "express";
import cookieParser from "cookie-parser";
import { RateLimitService } from "../services/rate-limit/rate-limit";

import dotenv from "dotenv";
dotenv.config();

import { errorHandeller } from "../middleware/error.middleware";
import { router } from "../routes";

const app: Application = express();

// Global middlewares
app.set("trust proxy", 1);
app.use(express.json());
app.use(cookieParser());
app.use(express.urlencoded({ extended: true }));

const rateLimitService = RateLimitService.getInstance();
app.use(rateLimitService.getGeneralRateLimit());

app.get("/", (_req, res) => {
  res.type("html").send(`
    <h1>Ok</h1>
  `);
});

// API routes
app.use("/api/v1", router);

// Global error handler
app.use(errorHandeller);

export { app };

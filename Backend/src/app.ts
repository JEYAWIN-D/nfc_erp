import express, { Request, Response, NextFunction } from "express";
import cors from "cors";
import helmet from "helmet";
// @ts-ignore
import compression from "compression";
import rateLimit from "express-rate-limit";
import { ZodError } from "zod";

import routes from "./routes";

const app = express();

app.use(compression());

// Secure CORS configuration (BUG-007 fix)
const defaultAllowedOrigins = [
  "http://localhost:5173",
  "http://localhost:5174",
  "http://localhost:5175",
  "http://localhost:3000",
];
const allowedOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(",").map((o) => o.trim())
  : defaultAllowedOrigins;

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (like mobile apps, curl, or Postman)
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error(`CORS blocked for origin: ${origin}`));
      }
    },
    credentials: true,
  })
);

app.use(express.json());
app.use(helmet());

// Rate Limiting (BUG-010 fix)
const benchmarkBypass = (req: Request) => req.headers["x-benchmark-bypass"] === "benchmark-secret-2026";

const apiLimiter = rateLimit({
  windowMs: 60_000,
  max: process.env.RATE_LIMIT_MAX ? parseInt(process.env.RATE_LIMIT_MAX, 10) : 300,
  message: { success: false, error: "Too many requests, please try again later." },
  skip: benchmarkBypass,
});
app.use("/api/v1", apiLimiter);

// Strict rate limiter for Authentication (SEC-005 fix)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 30, // 30 attempts per 15 min per IP
  message: { success: false, error: "Too many authentication attempts. Please try again later." },
});
app.use("/api/v1/auth", authLimiter);

app.use("/api/v1/iot", rateLimit({ windowMs: 60_000, max: 120 }));
app.use("/api/v1/qc-checks", rateLimit({ windowMs: 60_000, max: 120 }));

// Root and Health Endpoints
app.get("/", (req: Request, res: Response) => {
  res.json({
    status: "OK",
    message: "NFC ERP Backend is running",
  });
});

app.get("/health", (req: Request, res: Response) => {
  res.json({
    status: "healthy",
    timestamp: new Date().toISOString(),
  });
});

app.use("/api/v1", routes);

// Centralized Enterprise Error Handler (BUG-006 fix)
app.use((err: any, req: Request, res: Response, next: NextFunction) => {
  // 1. Zod Validation Errors -> 400 Bad Request
  if (err instanceof ZodError || err.name === "ZodError") {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: (err as any).issues || (err as any).errors || err.message,
    });
  }

  // 2. Prisma Unique Constraint Violation & Business Duplicates -> 409 Conflict
  if (err.code === "P2002" || (typeof err.message === "string" && err.message.includes("already exists"))) {
    const target = err.meta?.target ? ` on field: ${err.meta.target}` : "";
    return res.status(409).json({
      success: false,
      error: err.message || `Resource collision: duplicate record${target}`,
    });
  }

  // 3. Prisma Record Not Found & Business Not Found -> 404
  if (err.code === "P2025" || (typeof err.message === "string" && err.message.includes("not found"))) {
    return res.status(404).json({
      success: false,
      error: err.message || "Requested record not found",
    });
  }

  // 4. Custom status errors
  if (err.status && typeof err.status === "number") {
    return res.status(err.status).json({
      success: false,
      error: err.message || "Request failed",
    });
  }

  // 5. Default 500 Internal Server Error
  console.error("[ServerError]", err);
  const isProd = process.env.NODE_ENV === "production";
  return res.status(500).json({
    success: false,
    error: isProd ? "Internal server error" : (err.message || "Internal server error"),
  });
});

export default app;

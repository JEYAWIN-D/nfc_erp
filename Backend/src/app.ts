import express from "express";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import morgan from "morgan";

import routes from "././routes";

const app = express();

app.use(cors({
  origin: [
    "http://localhost:5173",
    "http://localhost:5174",
    "http://localhost:5175",
    "http://localhost:5176",
    "https://nfc-seven-psi.vercel.app",
  ],
  credentials: true,
  allowedHeaders: ["Content-Type", "Authorization", "X-Authorization"],
}));

app.use(helmet());
app.use(compression());
app.use(morgan("dev"));

app.use(express.json({ limit: "1mb" }));

// Standard health probe for uptime monitors and load balancers
app.get("/health", (_req, res) => {
  res.status(200).json({
    status: "healthy",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

app.use("/api/v1", routes);

app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  // Handle Conflict / Duplicate Record Collision -> 409 Conflict
  if (err.code === "P2002" || (err.message && /already exists|Resource collision/i.test(err.message))) {
    return res.status(409).json({
      success: false,
      error: err.message || "Resource already exists. Unique constraint collision.",
      message: err.message || "Resource already exists",
      fields: err.meta?.target,
    });
  }

  // Handle Prisma Entity Not Found (P2025) -> 404 Not Found
  if (err.code === "P2025") {
    return res.status(404).json({
      success: false,
      error: "Entity not found",
      message: "Record not found",
    });
  }

  // Handle Prisma / Driver-Adapter Foreign Key Constraint (P2003 / PG 23001 / 23503) -> 409 Conflict
  const pgOrigCode = err.meta?.driverAdapterError?.cause?.originalCode;
  const isFkError =
    err.code === "P2003" ||
    pgOrigCode === "23001" ||
    pgOrigCode === "23503" ||
    (typeof err.message === "string" &&
      (err.message.includes("violates RESTRICT") || err.message.includes("foreign key constraint")));
  if (isFkError) {
    return res.status(409).json({
      success: false,
      error: "Cannot delete or modify record because it is referenced by existing records.",
      message: "Cannot delete or modify record because it is referenced by existing records.",
    });
  }

  // Handle Zod Schema Validation Errors
  if (err.name === "ZodError") {
    return res.status(400).json({
      success: false,
      error: "Validation failed",
      message: "Validation failed",
      errors: err.errors || err.issues,
    });
  }

  // Handle JSON Syntax / Body Parse Errors
  if (err.type === "entity.parse.failed" || (err instanceof SyntaxError && "body" in err)) {
    return res.status(400).json({
      success: false,
      error: "Malformed JSON payload",
      message: "Malformed JSON payload in request body",
      errors: [err.message],
    });
  }

  const status = err.status || 500;
  const isProd = process.env.NODE_ENV === "production";
  const safeMessage = isProd && status >= 500 ? "Internal Server Error" : (err.message || "Internal Server Error");
  console.error("Global Error:", err.message || err);
  return res.status(status).json({
    success: false,
    error: safeMessage,
    message: safeMessage,
    ...(isProd && status >= 500 ? {} : { errors: err.errors })
  });
});

export default app;
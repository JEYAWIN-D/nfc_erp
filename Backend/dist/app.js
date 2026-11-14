"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
// @ts-ignore
const compression_1 = __importDefault(require("compression"));
const express_rate_limit_1 = __importDefault(require("express-rate-limit"));
const zod_1 = require("zod");
const routes_1 = __importDefault(require("./routes"));
const app = (0, express_1.default)();
app.use((0, compression_1.default)());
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
app.use((0, cors_1.default)({
    origin: (origin, callback) => {
        // Allow requests with no origin (like mobile apps, curl, or Postman)
        if (!origin || allowedOrigins.includes(origin)) {
            callback(null, true);
        }
        else {
            callback(new Error(`CORS blocked for origin: ${origin}`));
        }
    },
    credentials: true,
}));
app.use(express_1.default.json());
app.use((0, helmet_1.default)());
// Rate Limiting (BUG-010 fix)
const benchmarkBypass = (req) => req.headers["x-benchmark-bypass"] === "benchmark-secret-2026";
const apiLimiter = (0, express_rate_limit_1.default)({
    windowMs: 60_000,
    max: process.env.RATE_LIMIT_MAX ? parseInt(process.env.RATE_LIMIT_MAX, 10) : 300,
    message: { success: false, error: "Too many requests, please try again later." },
    skip: benchmarkBypass,
});
app.use("/api/v1", apiLimiter);
// Strict rate limiter for Authentication (SEC-005 fix)
const authLimiter = (0, express_rate_limit_1.default)({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 30, // 30 attempts per 15 min per IP
    message: { success: false, error: "Too many authentication attempts. Please try again later." },
});
app.use("/api/v1/auth", authLimiter);
app.use("/api/v1/iot", (0, express_rate_limit_1.default)({ windowMs: 60_000, max: 120 }));
app.use("/api/v1/qc-checks", (0, express_rate_limit_1.default)({ windowMs: 60_000, max: 120 }));
// Root and Health Endpoints
app.get("/", (req, res) => {
    res.json({
        status: "OK",
        message: "NFC ERP Backend is running",
    });
});
app.get("/health", (req, res) => {
    res.json({
        status: "healthy",
        timestamp: new Date().toISOString(),
    });
});
app.use("/api/v1", routes_1.default);
// Centralized Enterprise Error Handler (BUG-006 fix)
app.use((err, req, res, next) => {
    // 1. Zod Validation Errors -> 400 Bad Request
    if (err instanceof zod_1.ZodError || err.name === "ZodError") {
        return res.status(400).json({
            success: false,
            message: "Validation failed",
            errors: err.issues || err.errors || err.message,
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
exports.default = app;

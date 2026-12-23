"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const compression_1 = __importDefault(require("compression"));
const morgan_1 = __importDefault(require("morgan"));
const routes_1 = __importDefault(require("././routes"));
const app = (0, express_1.default)();
app.use((0, cors_1.default)({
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
app.use((0, helmet_1.default)());
app.use((0, compression_1.default)());
app.use((0, morgan_1.default)("dev"));
app.use(express_1.default.json({ limit: "1mb" }));
// Standard health probe for uptime monitors and load balancers
app.get("/health", (_req, res) => {
    res.status(200).json({
        status: "healthy",
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
    });
});
app.use("/api/v1", routes_1.default);
app.use((err, req, res, next) => {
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
    const isFkError = err.code === "P2003" ||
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
exports.default = app;

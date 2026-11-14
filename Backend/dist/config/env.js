"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.env = void 0;
const zod_1 = require("zod");
const dotenv_1 = __importDefault(require("dotenv"));
// Ensure .env is loaded before validation
dotenv_1.default.config();
const envSchema = zod_1.z.object({
    DATABASE_URL: zod_1.z.string().min(1, "DATABASE_URL is required"),
    PORT: zod_1.z.string().optional().default("5000"),
    NODE_ENV: zod_1.z.enum(["development", "production", "test"]).optional().default("development"),
    JWT_SECRET: zod_1.z.string().min(8, "JWT_SECRET must be at least 8 characters"),
    ALLOWED_ORIGINS: zod_1.z.string().optional(),
    DB_POOL_MAX: zod_1.z.string().optional().default("30"),
});
const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
    console.error("❌ Invalid environment variables:");
    parsed.error.issues.forEach((e) => {
        console.error(`  - ${e.path.join(".")}: ${e.message}`);
    });
    process.exit(1);
}
exports.env = parsed.data;

"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.env = void 0;
exports.getJwtSecret = getJwtSecret;
const zod_1 = require("zod");
const dotenv_1 = __importDefault(require("dotenv"));
// Ensure .env is loaded before validation
dotenv_1.default.config();
const envSchema = zod_1.z.object({
    DATABASE_URL: zod_1.z.string().min(1, "DATABASE_URL is required"),
    PORT: zod_1.z.string().optional().default("5000"),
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
const INSECURE_PLACEHOLDERS = new Set([
    "your_jwt_secret_key_here",
    "nfc_super_secret_key_2026",
]);
function getJwtSecret() {
    const secret = process.env.JWT_SECRET;
    if (process.env.NODE_ENV === "production") {
        if (!secret || secret.length < 16 || INSECURE_PLACEHOLDERS.has(secret)) {
            throw new Error("FATAL: A strong JWT_SECRET (>= 16 chars) must be configured in production.");
        }
        return secret;
    }
    return secret || "nfc_super_secret_key_2026";
}

import { z } from "zod";
import dotenv from "dotenv";

// Ensure .env is loaded before validation
dotenv.config();

const envSchema = z.object({
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  PORT: z.string().optional().default("5000"),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("❌ Invalid environment variables:");
  parsed.error.issues.forEach((e: z.ZodIssue) => {
    console.error(`  - ${e.path.join(".")}: ${e.message}`);
  });
  process.exit(1);
}

export const env = parsed.data;

const INSECURE_PLACEHOLDERS = new Set([
  "your_jwt_secret_key_here",
  "nfc_super_secret_key_2026",
]);

export function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (process.env.NODE_ENV === "production") {
    if (!secret || secret.length < 16 || INSECURE_PLACEHOLDERS.has(secret)) {
      throw new Error("FATAL: A strong JWT_SECRET (>= 16 chars) must be configured in production.");
    }
    return secret;
  }
  return secret || "nfc_super_secret_key_2026";
}

import { PrismaClient } from "@prisma/client";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";

import * as dotenv from "dotenv";
dotenv.config();

const connectionString = `${process.env.DATABASE_URL}`;

const pool = new Pool({
  connectionString,
  max: parseInt(process.env.DB_POOL_MAX || "30", 10),
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000, // 10s resilient timeout for serverless Neon cold starts
});
const adapter = new PrismaPg(pool);

// In production, suppress verbose query logs to prevent performance degradation and log pollution
const logLevels: Array<"query" | "info" | "warn" | "error"> =
  process.env.DEBUG_QUERIES === "true"
    ? ["query", "info", "warn", "error"]
    : ["error", "warn"];

const prisma = new PrismaClient({
  adapter,
  log: logLevels,
});

export default prisma;
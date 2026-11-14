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
  connectionTimeoutMillis: 5000,
});

// Guard against unhandled pool client terminations
pool.on("error", (err) => {
  console.error("[PostgreSQL Pool Error] Unexpected error on idle client:", err.message);
});

const adapter = new PrismaPg(pool);

const isProd = process.env.NODE_ENV === "production";

const prisma = new PrismaClient({
  adapter,
  log: isProd ? ["error", "warn"] : ["info", "warn", "error"],
});

export default prisma;
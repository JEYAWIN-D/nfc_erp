import dns from "node:dns";

// Resilient public DNS fallback for cloud/Neon database connections when local hotspot DNS refuses queries
try {
  dns.setServers(["8.8.8.8", "1.1.1.1"]);
  const origLookup = dns.lookup;
  dns.lookup = function (hostname: any, options: any, callback: any) {
    const cb = typeof options === "function" ? options : callback;
    const opt = typeof options === "object" ? options : {};
    dns.resolve4(hostname, (err, addrs) => {
      if (!err && addrs && addrs.length > 0) {
        if (opt && opt.all) {
          cb(null, addrs.map((a) => ({ address: a, family: 4 })));
        } else {
          cb(null, addrs[0], 4);
        }
      } else {
        origLookup(hostname, options, cb);
      }
    });
  } as any;
} catch {
  // Ignore fallback if in restricted env
}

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
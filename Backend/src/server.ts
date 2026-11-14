import dotenv from "dotenv";
dotenv.config();

import { env } from "./config/env";

import http from "http";
import app from "./app";
import { websocketService } from "./modules/websocket";

import prisma from "./config/prisma";

const PORT = process.env.PORT || 5000;

const server = http.createServer(app);

// Initialize WebSocket Service
websocketService.init(server);

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

// Graceful shutdown handling for PM2 and process termination signals
const handleGracefulShutdown = (signal: string) => {
  console.log(`[Process] Received ${signal}. Commencing graceful shutdown...`);
  server.close(async () => {
    console.log("[HTTP] Closed all active HTTP listeners.");
    try {
      await prisma.$disconnect();
      console.log("[Prisma] PostgreSQL connection pool released cleanly.");
      process.exit(0);
    } catch (err) {
      console.error("[Shutdown Error] Error during connection teardown:", err);
      process.exit(1);
    }
  });

  // Enforce termination if in-flight connections hang
  setTimeout(() => {
    console.error("[Process] Graceful shutdown timeout exceeded (10s). Forcing process exit.");
    process.exit(1);
  }, 10000);
};

process.on("SIGTERM", () => handleGracefulShutdown("SIGTERM"));
process.on("SIGINT", () => handleGracefulShutdown("SIGINT"));

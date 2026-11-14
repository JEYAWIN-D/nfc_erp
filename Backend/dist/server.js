"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const http_1 = __importDefault(require("http"));
const app_1 = __importDefault(require("./app"));
const websocket_1 = require("./modules/websocket");
const prisma_1 = __importDefault(require("./config/prisma"));
const PORT = process.env.PORT || 5000;
const server = http_1.default.createServer(app_1.default);
// Initialize WebSocket Service
websocket_1.websocketService.init(server);
server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
// Graceful shutdown handling for PM2 and process termination signals
const handleGracefulShutdown = (signal) => {
    console.log(`[Process] Received ${signal}. Commencing graceful shutdown...`);
    server.close(async () => {
        console.log("[HTTP] Closed all active HTTP listeners.");
        try {
            await prisma_1.default.$disconnect();
            console.log("[Prisma] PostgreSQL connection pool released cleanly.");
            process.exit(0);
        }
        catch (err) {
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

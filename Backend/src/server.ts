import dotenv from "dotenv";
dotenv.config();

// Ensure BigInt values can be serialized to JSON without runtime TypeError
if (typeof BigInt !== 'undefined') {
  (BigInt.prototype as any).toJSON = function () {
    return this.toString();
  };
}

import { env } from "./config/env";

import http from "http";
import app from "./app";
import { websocketService } from "./modules/websocket";
import { nxmTapProcessor } from "./modules/iot/service/nxm-tap-processor.service";

const PORT = process.env.PORT || 5000;

const server = http.createServer(app);

// Initialize WebSocket Service
websocketService.init(server);

// Initialize IoT Tap Processing Background Worker (processes nxm_tap_raw)
nxmTapProcessor.startBackgroundWorker(2500);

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

server.listen(Number(PORT), '0.0.0.0', () => {
  console.log(`Server running on port ${PORT}`);
});

"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
// Ensure BigInt values can be serialized to JSON without runtime TypeError
if (typeof BigInt !== 'undefined') {
    BigInt.prototype.toJSON = function () {
        return this.toString();
    };
}
const http_1 = __importDefault(require("http"));
const app_1 = __importDefault(require("./app"));
const websocket_1 = require("./modules/websocket");
const nxm_tap_processor_service_1 = require("./modules/iot/service/nxm-tap-processor.service");
const PORT = process.env.PORT || 5000;
const server = http_1.default.createServer(app_1.default);
// Initialize WebSocket Service
websocket_1.websocketService.init(server);
// Initialize IoT Tap Processing Background Worker (processes nxm_tap_raw)
nxm_tap_processor_service_1.nxmTapProcessor.startBackgroundWorker(2500);
app_1.default.get("/", (req, res) => {
    res.json({
        status: "OK",
        message: "NFC ERP Backend is running",
    });
});
app_1.default.get("/health", (req, res) => {
    res.json({
        status: "healthy",
        timestamp: new Date().toISOString(),
    });
});
server.listen(Number(PORT), '0.0.0.0', () => {
    console.log(`Server running on port ${PORT}`);
});

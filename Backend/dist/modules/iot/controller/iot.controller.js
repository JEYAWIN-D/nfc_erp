"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.IotController = void 0;
const iot_service_1 = require("../service/iot.service");
const nxm_tap_processor_service_1 = require("../service/nxm-tap-processor.service");
const prisma_1 = __importDefault(require("../../../config/prisma"));
const zod_1 = require("zod");
const service = new iot_service_1.IotService();
const ScanSchema = zod_1.z.object({
    tagCode: zod_1.z.string(),
    workerCardId: zod_1.z.string(),
    terminalCode: zod_1.z.string()
});
class IotController {
    async handleScan(req, res) {
        try {
            const data = ScanSchema.parse(req.body);
            const result = await service.handleScan(data.tagCode, data.workerCardId, data.terminalCode);
            return res.json({ success: true, data: result });
        }
        catch (e) {
            return res.status(400).json({ success: false, error: e.message });
        }
    }
    /**
     * Hardware ingress for raw IoT NFC taps.
     * Inserts into nxm_tap_raw and immediately evaluates operational workflow.
     */
    async handleTap(req, res) {
        try {
            const { eventId = `TAP-${Date.now()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`, nfcUid, uid, nxmTerminalId, terminalId, line = 'L1', direction, kind, payload } = req.body;
            const targetUid = (nfcUid || uid || '').trim();
            const targetTerminal = (nxmTerminalId || terminalId || '').trim();
            if (!targetUid || !targetTerminal) {
                return res.status(400).json({
                    success: false,
                    error: "Both nfcUid and nxmTerminalId are required for IoT tap ingress."
                });
            }
            // 0. Idempotency Check: if eventId was already received, return duplicate status gracefully
            const existingRaw = await prisma_1.default.nxm_tap_raw.findUnique({
                where: { eventId }
            });
            if (existingRaw) {
                return res.json({
                    success: true,
                    outcome: 'duplicate',
                    reason: 'already_processed',
                    data: {
                        eventId: existingRaw.eventId,
                        outcome: existingRaw.outcome,
                        reason: existingRaw.reason,
                        terminalId: existingRaw.terminalId,
                        workerId: existingRaw.workerId,
                        bundleId: existingRaw.bundleId
                    }
                });
            }
            // Normalize incoming tap time - prefer payload.event_time (hardware UTC)
            let parsedTapTime;
            if (req.body.payload?.event_time) {
                parsedTapTime = new Date(req.body.payload.event_time);
            }
            else if (req.body.tapTime) {
                const rawStr = String(req.body.tapTime);
                parsedTapTime = new Date(rawStr.replace(' ', 'T'));
            }
            else {
                parsedTapTime = new Date();
            }
            if (isNaN(parsedTapTime.getTime()))
                parsedTapTime = new Date();
            // 1. Audit trail in nxm_tap_raw
            const rawRecord = await prisma_1.default.nxm_tap_raw.create({
                data: {
                    eventId,
                    nfcUid: targetUid,
                    nxmTerminalId: String(targetTerminal),
                    line: String(line),
                    tapTime: parsedTapTime,
                    receivedAt: new Date(),
                    isOffline: !!req.body.isOffline,
                    kind: kind ? String(kind) : 'NFC_TAP',
                    direction: direction || null,
                    outcome: 'pending',
                    reason: 'awaiting_processing',
                    payload: payload || req.body
                }
            });
            // 2. Immediate operational processing
            const result = await nxm_tap_processor_service_1.nxmTapProcessor.processTapEvent(rawRecord);
            return res.json({
                success: result.success,
                outcome: result.outcome,
                reason: result.reason,
                data: result
            });
        }
        catch (e) {
            return res.status(500).json({ success: false, error: e.message });
        }
    }
    /**
     * Manually trigger reprocessing of any parked or pending events in nxm_tap_raw
     */
    async reprocessPending(req, res) {
        try {
            const summary = await nxm_tap_processor_service_1.nxmTapProcessor.processPendingEvents();
            return res.json({ success: true, summary });
        }
        catch (e) {
            return res.status(500).json({ success: false, error: e.message });
        }
    }
    async getDemoData(req, res) {
        try {
            const machineIdentifier = req.params.machineId;
            if (!machineIdentifier)
                throw new Error("Invalid machine ID");
            const data = await service.getDemoData(machineIdentifier);
            return res.json({ success: true, data });
        }
        catch (e) {
            return res.status(400).json({ success: false, error: e.message });
        }
    }
    async simulateDemoScan(req, res) {
        try {
            const machineIdentifier = req.params.machineId;
            if (!machineIdentifier)
                throw new Error("Invalid machine ID");
            const result = await service.simulateDemoScan(machineIdentifier);
            return res.json({ success: true, data: result });
        }
        catch (e) {
            return res.status(400).json({ success: false, error: e.message });
        }
    }
}
exports.IotController = IotController;

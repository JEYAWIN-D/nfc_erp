"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LiveFactoryController = void 0;
const live_factory_service_1 = require("../service/live-factory.service");
const websocket_1 = require("../../websocket");
class LiveFactoryController {
    service = new live_factory_service_1.LiveFactoryService();
    /** GET /api/v1/live-factory/snapshot */
    getSnapshot = async (req, res, next) => {
        try {
            const snapshot = await this.service.getSnapshot();
            res.json({ success: true, data: snapshot });
        }
        catch (err) {
            next(err);
        }
    };
    /** GET /api/v1/live-factory/ticker */
    getTicker = async (req, res, next) => {
        try {
            const limit = Number(req.query.limit) || 10;
            const events = await this.service.getRecentTickerEvents(limit);
            res.json({ success: true, data: events });
        }
        catch (err) {
            next(err);
        }
    };
    /** POST /api/v1/live-factory/machines/:id/status */
    setMachineStatus = async (req, res, next) => {
        try {
            const machineId = Number(req.params.id);
            const { status, reasonCodeId, note, reportedBy } = req.body;
            const event = await this.service.setMachineStatus({
                machineId,
                status,
                reasonCodeId,
                note,
                reportedBy,
                isSystemGenerated: false,
            });
            // Broadcast to all connected factory clients
            websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.MACHINE_STATUS_CHANGED, {
                machineId,
                status,
                reasonCodeId,
                changedAt: event.changedAt,
            });
            websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.FACTORY_TICKER_EVENT, {
                machineId,
                status,
                note,
                changedAt: event.changedAt,
            });
            res.json({ success: true, data: event });
        }
        catch (err) {
            next(err);
        }
    };
    /** POST /api/v1/live-factory/seed-reason-codes */
    seedReasonCodes = async (req, res, next) => {
        try {
            await this.service.seedReasonCodes();
            res.json({ success: true, message: 'Reason codes seeded' });
        }
        catch (err) {
            next(err);
        }
    };
}
exports.LiveFactoryController = LiveFactoryController;

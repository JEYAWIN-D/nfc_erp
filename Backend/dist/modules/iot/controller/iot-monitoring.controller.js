"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.iotMonitoringController = exports.IotMonitoringController = void 0;
const iot_command_service_1 = require("../service/iot-command.service");
const iot_signal_service_1 = require("../service/iot-signal.service");
const iot_monitoring_service_1 = require("../service/iot-monitoring.service");
class IotMonitoringController {
    /**
     * Inbound hardware signal ingress (Direction B: IoT to ERP)
     */
    async handleSignal(req, res) {
        try {
            const result = await iot_signal_service_1.iotSignalService.processSignal(req.body);
            const statusCode = result.success ? 200 : (result.mismatch ? 403 : 400);
            return res.status(statusCode).json({
                success: result.success,
                data: result
            });
        }
        catch (e) {
            return res.status(400).json({ success: false, error: e.message });
        }
    }
    /**
     * Hardware acknowledgement of ERP command (Direction A: Device Ack)
     */
    async acknowledgeCommand(req, res) {
        try {
            const commandUuid = Array.isArray(req.params.commandUuid) ? req.params.commandUuid[0] : req.params.commandUuid;
            const result = await iot_command_service_1.iotCommandService.acknowledgeCommand(commandUuid, req.body);
            return res.json({ success: true, data: result });
        }
        catch (e) {
            return res.status(400).json({ success: false, error: e.message });
        }
    }
    /**
     * Manual or automated retry of an IoT command
     */
    async retryCommand(req, res) {
        try {
            const commandUuid = Array.isArray(req.params.commandUuid) ? req.params.commandUuid[0] : req.params.commandUuid;
            const result = await iot_command_service_1.iotCommandService.retryCommand(commandUuid);
            return res.json({ success: true, data: result });
        }
        catch (e) {
            return res.status(400).json({ success: false, error: e.message });
        }
    }
    /**
     * Outgoing command audit logs with filters & pagination
     */
    async getCommands(req, res) {
        try {
            const result = await iot_monitoring_service_1.iotMonitoringService.getCommands({
                deviceId: req.query.deviceId,
                machineId: req.query.machineId ? Number(req.query.machineId) : undefined,
                commandType: req.query.commandType,
                deliveryStatus: req.query.deliveryStatus,
                page: req.query.page ? Number(req.query.page) : 1,
                limit: req.query.limit ? Number(req.query.limit) : 20,
            });
            return res.json({ success: true, data: result });
        }
        catch (e) {
            return res.status(500).json({ success: false, error: e.message });
        }
    }
    /**
     * Incoming hardware signal audit logs with filters & pagination
     */
    async getEvents(req, res) {
        try {
            const result = await iot_monitoring_service_1.iotMonitoringService.getEvents({
                deviceId: req.query.deviceId,
                machineId: req.query.machineId ? Number(req.query.machineId) : undefined,
                eventType: req.query.eventType,
                validationResult: req.query.validationResult,
                processingStatus: req.query.processingStatus,
                page: req.query.page ? Number(req.query.page) : 1,
                limit: req.query.limit ? Number(req.query.limit) : 20,
            });
            return res.json({ success: true, data: result });
        }
        catch (e) {
            return res.status(500).json({ success: false, error: e.message });
        }
    }
    /**
     * Active and historical machine operator sessions
     */
    async getOperatorSessions(req, res) {
        try {
            const result = await iot_monitoring_service_1.iotMonitoringService.getOperatorSessions({
                machineId: req.query.machineId ? Number(req.query.machineId) : undefined,
                workerId: req.query.workerId ? Number(req.query.workerId) : undefined,
                status: req.query.status,
            });
            return res.json({ success: true, data: result });
        }
        catch (e) {
            return res.status(500).json({ success: false, error: e.message });
        }
    }
    /**
     * Live machine status matrix (Planned vs Verified Actual Operator, NFC state, Sync state)
     */
    async getLiveMachineStatus(req, res) {
        try {
            const result = await iot_monitoring_service_1.iotMonitoringService.getLiveMachineStatus();
            return res.json({ success: true, data: result });
        }
        catch (e) {
            return res.status(500).json({ success: false, error: e.message });
        }
    }
    /**
     * Aggregated KPI statistics for the IoT monitoring header
     */
    async getMonitoringStats(req, res) {
        try {
            const result = await iot_monitoring_service_1.iotMonitoringService.getMonitoringStats();
            return res.json({ success: true, data: result });
        }
        catch (e) {
            return res.status(500).json({ success: false, error: e.message });
        }
    }
    /**
     * Simulator: Send device acknowledgement
     */
    async simulateDeviceAck(req, res) {
        try {
            const { commandUuid } = req.body;
            if (!commandUuid)
                throw new Error("commandUuid is required");
            const result = await iot_command_service_1.iotCommandService.acknowledgeCommand(commandUuid, {
                status: "OK",
                acknowledgedBy: req.body.deviceId || "SIMULATOR",
                timestamp: new Date().toISOString()
            });
            return res.json({ success: true, data: result });
        }
        catch (e) {
            return res.status(400).json({ success: false, error: e.message });
        }
    }
    /**
     * Simulator: Physical NFC card tap at a machine
     */
    async simulateNfcTap(req, res) {
        try {
            const { deviceId, nfcId, seatId } = req.body;
            const result = await iot_signal_service_1.iotSignalService.processSignal({
                event_type: "STAFF_NFC_TAP",
                device_id: deviceId,
                nfc_id: nfcId,
                seat_id: seatId,
                event_timestamp: new Date().toISOString()
            });
            return res.json({ success: result.success, data: result });
        }
        catch (e) {
            return res.status(400).json({ success: false, error: e.message });
        }
    }
    /**
     * Simulator: Physical bundle barcode/RFID scan at a machine
     */
    async simulateBundleScan(req, res) {
        try {
            const { deviceId, tagCode } = req.body;
            const result = await iot_signal_service_1.iotSignalService.processSignal({
                event_type: "BUNDLE_SCAN",
                device_id: deviceId,
                tag_code: tagCode,
                event_timestamp: new Date().toISOString()
            });
            return res.json({ success: result.success, data: result });
        }
        catch (e) {
            return res.status(400).json({ success: false, error: e.message });
        }
    }
}
exports.IotMonitoringController = IotMonitoringController;
exports.iotMonitoringController = new IotMonitoringController();

"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ShiftController = void 0;
const shift_service_1 = require("../service/shift.service");
const shift_validation_1 = require("../validation/shift.validation");
class ShiftController {
    service = new shift_service_1.ShiftService();
    // ==========================================
    // SHIFT MASTER
    // ==========================================
    create = async (req, res) => {
        try {
            const data = shift_validation_1.createShiftSchema.parse(req.body);
            const shift = await this.service.create(data);
            res.status(201).json({ success: true, data: shift });
        }
        catch (err) {
            res.status(400).json({ success: false, message: err.message || "Failed to create shift" });
        }
    };
    getAll = async (req, res) => {
        try {
            const result = await this.service.getAll(req.query);
            res.status(200).json({ success: true, data: result.data, total: result.total, page: result.page, limit: result.limit });
        }
        catch (err) {
            res.status(400).json({ success: false, message: err.message || "Failed to fetch shifts" });
        }
    };
    getById = async (req, res) => {
        try {
            const shift = await this.service.getById(Number(req.params.id));
            res.status(200).json({ success: true, data: shift });
        }
        catch (err) {
            res.status(404).json({ success: false, message: err.message || "Shift not found" });
        }
    };
    update = async (req, res) => {
        try {
            const data = shift_validation_1.updateShiftSchema.parse(req.body);
            const shift = await this.service.update(Number(req.params.id), data);
            res.status(200).json({ success: true, data: shift });
        }
        catch (err) {
            res.status(400).json({ success: false, message: err.message || "Failed to update shift" });
        }
    };
    changeStatus = async (req, res) => {
        try {
            const { status } = shift_validation_1.changeShiftStatusSchema.parse(req.body);
            const shift = await this.service.changeStatus(Number(req.params.id), status);
            res.status(200).json({ success: true, data: shift });
        }
        catch (err) {
            res.status(400).json({ success: false, message: err.message || "Failed to change shift status" });
        }
    };
    delete = async (req, res) => {
        try {
            await this.service.delete(Number(req.params.id));
            res.status(200).json({ success: true, message: "Shift deleted successfully" });
        }
        catch (err) {
            res.status(400).json({ success: false, message: err.message || "Failed to delete shift" });
        }
    };
    // ==========================================
    // SHIFT HANDOVERS
    // ==========================================
    createHandover = async (req, res) => {
        try {
            const data = shift_validation_1.shiftHandoverSchema.parse(req.body);
            const handover = await this.service.createHandover(data);
            res.status(201).json({ success: true, data: handover });
        }
        catch (err) {
            res.status(400).json({ success: false, message: err.message || "Failed to create handover" });
        }
    };
    getHandovers = async (req, res) => {
        try {
            const handovers = await this.service.getHandovers(req.query);
            res.status(200).json({ success: true, data: handovers });
        }
        catch (err) {
            res.status(400).json({ success: false, message: err.message || "Failed to fetch handovers" });
        }
    };
    getHandoverById = async (req, res) => {
        try {
            const handover = await this.service.getHandoverById(Number(req.params.id));
            res.status(200).json({ success: true, data: handover });
        }
        catch (err) {
            res.status(404).json({ success: false, message: err.message || "Handover not found" });
        }
    };
    acknowledgeHandover = async (req, res) => {
        try {
            const data = shift_validation_1.acknowledgeShiftHandoverSchema.parse(req.body);
            const handover = await this.service.acknowledgeHandover(Number(req.params.id), data);
            res.status(200).json({ success: true, data: handover });
        }
        catch (err) {
            res.status(400).json({ success: false, message: err.message || "Failed to acknowledge handover" });
        }
    };
    // ==========================================
    // SHIFT SCHEDULES & ALLOCATIONS
    // ==========================================
    createSchedule = async (req, res) => {
        try {
            const data = shift_validation_1.createShiftScheduleSchema.parse(req.body);
            const schedule = await this.service.createSchedule(data);
            res.status(201).json({ success: true, data: schedule });
        }
        catch (err) {
            res.status(400).json({ success: false, message: err.message || "Failed to create schedule" });
        }
    };
    getSchedules = async (req, res) => {
        try {
            const schedules = await this.service.getSchedules(req.query);
            res.status(200).json({ success: true, data: schedules });
        }
        catch (err) {
            res.status(400).json({ success: false, message: err.message || "Failed to fetch schedules" });
        }
    };
    updateSchedule = async (req, res) => {
        try {
            const data = shift_validation_1.updateShiftScheduleSchema.parse(req.body);
            const schedule = await this.service.updateSchedule(Number(req.params.id), data);
            res.status(200).json({ success: true, data: schedule });
        }
        catch (err) {
            res.status(400).json({ success: false, message: err.message || "Failed to update schedule" });
        }
    };
    deleteSchedule = async (req, res) => {
        try {
            await this.service.deleteSchedule(Number(req.params.id));
            res.status(200).json({ success: true, message: "Schedule cancelled successfully" });
        }
        catch (err) {
            res.status(400).json({ success: false, message: err.message || "Failed to delete schedule" });
        }
    };
    // ==========================================
    // DOWNTIME TRACKING
    // ==========================================
    createDowntime = async (req, res) => {
        try {
            const data = shift_validation_1.createShiftDowntimeSchema.parse(req.body);
            const downtime = await this.service.createDowntime(data);
            res.status(201).json({ success: true, data: downtime });
        }
        catch (err) {
            res.status(400).json({ success: false, message: err.message || "Failed to log downtime" });
        }
    };
    getDowntimes = async (req, res) => {
        try {
            const downtimes = await this.service.getDowntimes(req.query);
            res.status(200).json({ success: true, data: downtimes });
        }
        catch (err) {
            res.status(400).json({ success: false, message: err.message || "Failed to fetch downtimes" });
        }
    };
    resolveDowntime = async (req, res) => {
        try {
            const data = shift_validation_1.resolveShiftDowntimeSchema.parse(req.body);
            const downtime = await this.service.resolveDowntime(Number(req.params.id), data);
            res.status(200).json({ success: true, data: downtime });
        }
        catch (err) {
            res.status(400).json({ success: false, message: err.message || "Failed to resolve downtime" });
        }
    };
    // ==========================================
    // ALERTS & EXCEPTIONS
    // ==========================================
    createAlert = async (req, res) => {
        try {
            const data = shift_validation_1.createShiftAlertSchema.parse(req.body);
            const alert = await this.service.createAlert(data);
            res.status(201).json({ success: true, data: alert });
        }
        catch (err) {
            res.status(400).json({ success: false, message: err.message || "Failed to create alert" });
        }
    };
    getAlerts = async (req, res) => {
        try {
            const alerts = await this.service.getAlerts(req.query);
            res.status(200).json({ success: true, data: alerts });
        }
        catch (err) {
            res.status(400).json({ success: false, message: err.message || "Failed to fetch alerts" });
        }
    };
    resolveAlert = async (req, res) => {
        try {
            const data = shift_validation_1.resolveShiftAlertSchema.parse(req.body);
            const alert = await this.service.resolveAlert(Number(req.params.id), data);
            res.status(200).json({ success: true, data: alert });
        }
        catch (err) {
            res.status(400).json({ success: false, message: err.message || "Failed to resolve alert" });
        }
    };
    // ==========================================
    // REAL-TIME MONITORING
    // ==========================================
    getMonitoringDashboard = async (req, res) => {
        try {
            const shiftId = req.query.shiftId ? Number(req.query.shiftId) : undefined;
            const date = req.query.date;
            const data = await this.service.getMonitoringDashboard(shiftId, date);
            res.status(200).json({ success: true, data });
        }
        catch (err) {
            res.status(400).json({ success: false, message: err.message || "Failed to fetch dashboard data" });
        }
    };
    getMonitoringHierarchy = async (req, res) => {
        try {
            const shiftId = req.query.shiftId ? Number(req.query.shiftId) : undefined;
            const data = await this.service.getMonitoringHierarchy(shiftId);
            res.status(200).json({ success: true, data });
        }
        catch (err) {
            res.status(400).json({ success: false, message: err.message || "Failed to fetch production hierarchy" });
        }
    };
    getMonitoringStaff = async (req, res) => {
        try {
            const shiftId = req.query.shiftId ? Number(req.query.shiftId) : undefined;
            const date = req.query.date;
            const data = await this.service.getMonitoringStaff(shiftId, date);
            res.status(200).json({ success: true, data });
        }
        catch (err) {
            res.status(400).json({ success: false, message: err.message || "Failed to fetch staff monitoring data" });
        }
    };
    reallocateStaff = async (req, res) => {
        try {
            const data = shift_validation_1.reallocateStaffSchema.parse(req.body);
            const result = await this.service.reallocateStaff(data);
            res.status(200).json({ success: true, data: result, message: "Worker successfully reallocated" });
        }
        catch (err) {
            res.status(400).json({ success: false, message: err.message || "Failed to reallocate worker" });
        }
    };
    getMonitoringBundles = async (req, res) => {
        try {
            const shiftId = req.query.shiftId ? Number(req.query.shiftId) : undefined;
            const productionOrderId = req.query.productionOrderId ? Number(req.query.productionOrderId) : undefined;
            const data = await this.service.getMonitoringBundles(shiftId, productionOrderId);
            res.status(200).json({ success: true, data });
        }
        catch (err) {
            res.status(400).json({ success: false, message: err.message || "Failed to fetch bundles monitoring data" });
        }
    };
    getMonitoringQC = async (req, res) => {
        try {
            const shiftId = req.query.shiftId ? Number(req.query.shiftId) : undefined;
            const date = req.query.date;
            const data = await this.service.getMonitoringQC(shiftId, date);
            res.status(200).json({ success: true, data });
        }
        catch (err) {
            res.status(400).json({ success: false, message: err.message || "Failed to fetch QC shift data" });
        }
    };
    getShiftSummaryReport = async (req, res) => {
        try {
            const shiftId = Number(req.params.id);
            const date = req.query.date;
            const data = await this.service.getShiftSummaryReport(shiftId, date);
            res.status(200).json({ success: true, data });
        }
        catch (err) {
            res.status(400).json({ success: false, message: err.message || "Failed to generate shift summary report" });
        }
    };
}
exports.ShiftController = ShiftController;

"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.iotDemoController = exports.IotDemoController = void 0;
const iot_demo_service_1 = require("../service/iot-demo.service");
class IotDemoController {
    async getContext(req, res) {
        try {
            const orderIdStr = req.query.orderId;
            const parsedOrderId = orderIdStr ? Number(orderIdStr) : undefined;
            const orderId = parsedOrderId && !isNaN(parsedOrderId) ? parsedOrderId : undefined;
            const context = await iot_demo_service_1.iotDemoService.getOrderWorkflowContext(orderId);
            return res.status(200).json({ success: true, data: context });
        }
        catch (err) {
            return res.status(500).json({ success: false, error: err.message });
        }
    }
    async toggleWorker(req, res) {
        try {
            const { workerId } = req.body;
            if (!workerId) {
                return res.status(400).json({ success: false, error: 'workerId is required' });
            }
            const result = await iot_demo_service_1.iotDemoService.toggleWorker(Number(workerId));
            return res.status(200).json({ success: true, data: result });
        }
        catch (err) {
            return res.status(400).json({ success: false, error: err.message || 'Worker toggle failed' });
        }
    }
    async setOperatorLeave(req, res) {
        try {
            const { workerId, attendanceStatus, productionOrderId } = req.body;
            if (!workerId || !attendanceStatus) {
                return res.status(400).json({ success: false, error: 'workerId and attendanceStatus are required' });
            }
            const result = await iot_demo_service_1.iotDemoService.setOperatorLeave({
                workerId: Number(workerId),
                attendanceStatus: String(attendanceStatus).toUpperCase(),
                productionOrderId: productionOrderId ? Number(productionOrderId) : undefined,
            });
            return res.status(200).json({ success: true, data: result });
        }
        catch (err) {
            return res.status(400).json({ success: false, error: err.message || 'Failed to update operator leave status' });
        }
    }
    async swapOperator(req, res) {
        try {
            const { productionOrderId, operationId, machineId, currentWorkerId, replacementWorkerId, reason } = req.body;
            if (!productionOrderId || !currentWorkerId || !replacementWorkerId) {
                return res.status(400).json({
                    success: false,
                    error: 'productionOrderId, currentWorkerId, and replacementWorkerId are required',
                });
            }
            const result = await iot_demo_service_1.iotDemoService.swapOperator({
                productionOrderId: Number(productionOrderId),
                operationId: operationId ? Number(operationId) : undefined,
                machineId: machineId ? Number(machineId) : undefined,
                currentWorkerId: Number(currentWorkerId),
                replacementWorkerId: Number(replacementWorkerId),
                reason,
            });
            return res.status(200).json({ success: true, data: result });
        }
        catch (err) {
            return res.status(400).json({ success: false, error: err.message || 'Failed to swap operator' });
        }
    }
    async toggleMachine(req, res) {
        try {
            const { machineId, targetStatus } = req.body;
            if (!machineId) {
                return res.status(400).json({ success: false, error: 'machineId is required' });
            }
            const result = await iot_demo_service_1.iotDemoService.toggleMachine(Number(machineId), targetStatus);
            return res.status(200).json({ success: true, data: result });
        }
        catch (err) {
            return res.status(400).json({ success: false, error: err.message || 'Machine toggle failed' });
        }
    }
    async advanceBundle(req, res) {
        try {
            const { bundleId, workerId, qcStaffId, verifyDirect } = req.body;
            if (!bundleId) {
                return res.status(400).json({ success: false, error: 'bundleId is required' });
            }
            const result = await iot_demo_service_1.iotDemoService.advanceBundle(Number(bundleId), workerId ? Number(workerId) : undefined, qcStaffId ? Number(qcStaffId) : undefined, Boolean(verifyDirect));
            return res.status(200).json({ success: true, data: result });
        }
        catch (err) {
            return res.status(400).json({ success: false, error: err.message || 'Failed to advance bundle' });
        }
    }
    async verifyBundleQC(req, res) {
        try {
            const { bundleId, qcStaffId, defectiveQty, defectCategory, severity, notes, returnToOperationId } = req.body;
            if (!bundleId) {
                return res.status(400).json({ success: false, error: 'bundleId is required' });
            }
            const result = await iot_demo_service_1.iotDemoService.verifyBundleQC({
                bundleId: Number(bundleId),
                qcStaffId: qcStaffId ? Number(qcStaffId) : undefined,
                defectiveQty: defectiveQty !== undefined ? Number(defectiveQty) : 0,
                defectCategory,
                severity,
                notes,
                returnToOperationId: returnToOperationId ? Number(returnToOperationId) : undefined,
            });
            return res.status(200).json({ success: true, data: result });
        }
        catch (err) {
            return res.status(400).json({ success: false, error: err.message || 'Failed to verify QC for bundle' });
        }
    }
    async resetDemo(req, res) {
        try {
            const { productionOrderId } = req.body;
            const result = await iot_demo_service_1.iotDemoService.resetDemo(productionOrderId ? Number(productionOrderId) : undefined);
            return res.status(200).json({ success: true, data: result });
        }
        catch (err) {
            return res.status(400).json({ success: false, error: err.message || 'Failed to reset demo' });
        }
    }
    async getActivityLogs(_req, res) {
        try {
            const logs = await iot_demo_service_1.iotDemoService.getActivityLogs();
            return res.status(200).json({ success: true, data: logs });
        }
        catch (err) {
            return res.status(500).json({ success: false, error: err.message });
        }
    }
}
exports.IotDemoController = IotDemoController;
exports.iotDemoController = new IotDemoController();

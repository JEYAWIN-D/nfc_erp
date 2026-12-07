import { Request, Response } from 'express';
import { iotDemoService } from '../service/iot-demo.service';

export class IotDemoController {
  async getContext(req: Request, res: Response) {
    try {
      const orderIdStr = req.query.orderId as string;
      const parsedOrderId = orderIdStr ? Number(orderIdStr) : undefined;
      const orderId = parsedOrderId && !isNaN(parsedOrderId) ? parsedOrderId : undefined;
      const context = await iotDemoService.getOrderWorkflowContext(orderId);
      return res.status(200).json({ success: true, data: context });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  async toggleWorker(req: Request, res: Response) {
    try {
      const { workerId } = req.body;
      if (!workerId) {
        return res.status(400).json({ success: false, error: 'workerId is required' });
      }
      const result = await iotDemoService.toggleWorker(Number(workerId));
      return res.status(200).json({ success: true, data: result });
    } catch (err: any) {
      return res.status(400).json({ success: false, error: err.message || 'Worker toggle failed' });
    }
  }

  async setOperatorLeave(req: Request, res: Response) {
    try {
      const { workerId, attendanceStatus, productionOrderId } = req.body;
      if (!workerId || !attendanceStatus) {
        return res.status(400).json({ success: false, error: 'workerId and attendanceStatus are required' });
      }
      const result = await iotDemoService.setOperatorLeave({
        workerId: Number(workerId),
        attendanceStatus: String(attendanceStatus).toUpperCase() as 'PRESENT' | 'ON_LEAVE' | 'ABSENT',
        productionOrderId: productionOrderId ? Number(productionOrderId) : undefined,
      });
      return res.status(200).json({ success: true, data: result });
    } catch (err: any) {
      return res.status(400).json({ success: false, error: err.message || 'Failed to update operator leave status' });
    }
  }

  async swapOperator(req: Request, res: Response) {
    try {
      const { productionOrderId, operationId, machineId, currentWorkerId, replacementWorkerId, reason } = req.body;
      if (!productionOrderId || !currentWorkerId || !replacementWorkerId) {
        return res.status(400).json({
          success: false,
          error: 'productionOrderId, currentWorkerId, and replacementWorkerId are required',
        });
      }
      const result = await iotDemoService.swapOperator({
        productionOrderId: Number(productionOrderId),
        operationId: operationId ? Number(operationId) : undefined,
        machineId: machineId ? Number(machineId) : undefined,
        currentWorkerId: Number(currentWorkerId),
        replacementWorkerId: Number(replacementWorkerId),
        reason,
      });
      return res.status(200).json({ success: true, data: result });
    } catch (err: any) {
      return res.status(400).json({ success: false, error: err.message || 'Failed to swap operator' });
    }
  }

  async toggleMachine(req: Request, res: Response) {
    try {
      const { machineId, targetStatus } = req.body;
      if (!machineId) {
        return res.status(400).json({ success: false, error: 'machineId is required' });
      }
      const result = await iotDemoService.toggleMachine(Number(machineId), targetStatus);
      return res.status(200).json({ success: true, data: result });
    } catch (err: any) {
      return res.status(400).json({ success: false, error: err.message || 'Machine toggle failed' });
    }
  }

  async advanceBundle(req: Request, res: Response) {
    try {
      const { bundleId, workerId, qcStaffId, verifyDirect } = req.body;
      if (!bundleId) {
        return res.status(400).json({ success: false, error: 'bundleId is required' });
      }
      const result = await iotDemoService.advanceBundle(
        Number(bundleId),
        workerId ? Number(workerId) : undefined,
        qcStaffId ? Number(qcStaffId) : undefined,
        Boolean(verifyDirect)
      );
      return res.status(200).json({ success: true, data: result });
    } catch (err: any) {
      return res.status(400).json({ success: false, error: err.message || 'Failed to advance bundle' });
    }
  }

  async verifyBundleQC(req: Request, res: Response) {
    try {
      const { bundleId, qcStaffId, defectiveQty, defectCategory, severity, notes, returnToOperationId } = req.body;
      if (!bundleId) {
        return res.status(400).json({ success: false, error: 'bundleId is required' });
      }
      const result = await iotDemoService.verifyBundleQC({
        bundleId: Number(bundleId),
        qcStaffId: qcStaffId ? Number(qcStaffId) : undefined,
        defectiveQty: defectiveQty !== undefined ? Number(defectiveQty) : 0,
        defectCategory,
        severity,
        notes,
        returnToOperationId: returnToOperationId ? Number(returnToOperationId) : undefined,
      });
      return res.status(200).json({ success: true, data: result });
    } catch (err: any) {
      return res.status(400).json({ success: false, error: err.message || 'Failed to verify QC for bundle' });
    }
  }

  async resetDemo(req: Request, res: Response) {
    try {
      const { productionOrderId } = req.body;
      const result = await iotDemoService.resetDemo(productionOrderId ? Number(productionOrderId) : undefined);
      return res.status(200).json({ success: true, data: result });
    } catch (err: any) {
      return res.status(400).json({ success: false, error: err.message || 'Failed to reset demo' });
    }
  }

  async getActivityLogs(_req: Request, res: Response) {
    try {
      const logs = await iotDemoService.getActivityLogs();
      return res.status(200).json({ success: true, data: logs });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }
}

export const iotDemoController = new IotDemoController();

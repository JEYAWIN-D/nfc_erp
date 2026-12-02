import { Request, Response, NextFunction } from 'express';
import { QCService } from '../service/qc.service';
import {
  QCStaffAllocationSchema,
  QCStaffSwapSchema,
  QCStaffTransferSchema,
  QCTapEventSchema,
  QCSubmitInspectionSchema,
  QCSupervisorCloseSchema,
  QCDefectUpdateSchema
} from '../validation/qc.validation';

const qcService = new QCService();

export class QCController {
  // ─── Allocations ───
  async allocateStaff(req: Request, res: Response, next: NextFunction) {
    try {
      const validated = QCStaffAllocationSchema.parse(req.body);
      const result = await qcService.allocateStaff(validated);
      res.status(201).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }

  async getAllocations(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await qcService.getAllocations(req.query);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }

  async getAllocationById(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ success: false, message: 'Invalid allocation ID' });
      }
      const result = await qcService.getAllocationById(id);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }

  async updateAllocation(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ success: false, message: 'Invalid allocation ID' });
      }
      const result = await qcService.updateAllocation(id, req.body);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }

  async swapStaff(req: Request, res: Response, next: NextFunction) {
    try {
      const validated = QCStaffSwapSchema.parse(req.body);
      const result = await qcService.swapStaff(validated);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }

  async transferLocation(req: Request, res: Response, next: NextFunction) {
    try {
      const validated = QCStaffTransferSchema.parse(req.body);
      const result = await qcService.transferLocation(validated);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }

  async deleteAllocation(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ success: false, message: 'Invalid allocation ID' });
      }
      const reason = req.body.reason || 'Allocation removed by supervisor';
      const result = await qcService.deleteAllocation(id, reason);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }

  async getAllocationHistory(req: Request, res: Response, next: NextFunction) {
    try {
      const orderId = Number(req.params.productionOrderId);
      if (!Number.isInteger(orderId) || orderId <= 0) {
        return res.status(400).json({ success: false, message: 'Invalid production order ID' });
      }
      const result = await qcService.getAllocationHistory(orderId);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }

  // ─── RFID First Tap & Second Tap IoT ───
  async handleTap(req: Request, res: Response, next: NextFunction) {
    try {
      const validated = QCTapEventSchema.parse(req.body);
      const result = await qcService.handleQCTap(validated);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }

  // ─── Sessions ───
  async submitInspection(req: Request, res: Response, next: NextFunction) {
    try {
      const sessionId = String(req.params.id);
      const validated = QCSubmitInspectionSchema.parse(req.body);
      const result = await qcService.submitInspectionResults(sessionId, validated);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }

  async supervisorClose(req: Request, res: Response, next: NextFunction) {
    try {
      const sessionId = String(req.params.id);
      const validated = QCSupervisorCloseSchema.parse(req.body);
      const result = await qcService.supervisorCloseSession(sessionId, validated);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }

  async getSessions(req: Request, res: Response, next: NextFunction) {
    try {
      const where: any = {};
      if (req.query.status) where.status = req.query.status;
      if (req.query.qcStaffId) where.qcStaffId = Number(req.query.qcStaffId);
      if (req.query.productionOrderId) where.productionOrderId = Number(req.query.productionOrderId);
      const limit = Number(req.query.limit) || 100;
      const skip = Number(req.query.skip) || 0;
      const result = await qcService['repo'].findSessions(where, limit, skip);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }

  async getSessionById(req: Request, res: Response, next: NextFunction) {
    try {
      const sessionId = String(req.params.id);
      const result = await qcService['repo'].findSessionById(sessionId);
      if (!result) return res.status(404).json({ success: false, error: 'Session not found' });
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }

  // ─── Defects ───
  async getDefects(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await qcService.getDefects(req.query);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }

  async updateDefect(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      const validated = QCDefectUpdateSchema.parse(req.body);
      const result = await qcService.updateDefectStatus(id, validated);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }

  async getDefectCategories(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await qcService.getDefectCategories();
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }

  async createDefectCategory(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await qcService.createDefectCategory(req.body);
      res.status(201).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }

  // ─── Dashboards & Reports ───
  async getQCDashboard(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await qcService.getQCDashboard(req.query);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }

  async getProjectReport(req: Request, res: Response, next: NextFunction) {
    try {
      const orderId = Number(req.params.productionOrderId);
      const result = await qcService.getProjectQCReport(orderId);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }

  async getFactoryReport(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await qcService.getFactoryQCReport(req.query);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }

  async getStaffAllocationReport(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await qcService.getQCStaffAllocationReport(req.query);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }

  async getInspectionRules(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await qcService.getInspectionRules();
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }

  async saveInspectionRule(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await qcService.saveInspectionRule(req.body);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }
}

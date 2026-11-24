import { Request, Response } from "express";
import { ProductionOrderService } from "../service/production-order.service";
import { orderTraceabilityService } from "../service/order-traceability.service";
import { createProductionOrderSchema, updateProductionOrderSchema, updateProductionOrderStatusSchema } from "../validation/production-order.validation";

export class ProductionOrderController {
  private service: ProductionOrderService;

  constructor() {
    this.service = new ProductionOrderService();
  }

  create = async (req: Request, res: Response): Promise<void> => {
    try {
      const validatedData = createProductionOrderSchema.parse(req.body);
      const result = await this.service.create(validatedData as any);
      res.status(201).json({ success: true, data: result });
    } catch (error: any) {
      res.status(400).json({ success: false, error: error.message });
    }
  };

  findAll = async (req: Request, res: Response): Promise<void> => {
    try {
      const result = await this.service.findAll();
      res.json({ success: true, data: result });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  };

  findById = async (req: Request, res: Response): Promise<void> => {
    try {
      const result = await this.service.findById(Number(req.params.id));
      res.json({ success: true, data: result });
    } catch (error: any) {
      res.status(404).json({ success: false, error: error.message });
    }
  };

  /**
   * Complete Order Traceability & Historical Manufacturing Intelligence
   */
  getTraceability = async (req: Request, res: Response): Promise<void> => {
    try {
      const orderId = Number(req.params.id);
      const filters = {
        startDate: req.query.startDate ? String(req.query.startDate) : undefined,
        endDate: req.query.endDate ? String(req.query.endDate) : undefined,
        shiftId: req.query.shiftId ? Number(req.query.shiftId) : undefined,
        workerId: req.query.workerId ? Number(req.query.workerId) : undefined,
        bundleId: req.query.bundleId ? Number(req.query.bundleId) : undefined,
        qcStaffId: req.query.qcStaffId ? Number(req.query.qcStaffId) : undefined,
        machineId: req.query.machineId ? Number(req.query.machineId) : undefined,
        page: req.query.page ? Number(req.query.page) : undefined,
        limit: req.query.limit ? Number(req.query.limit) : undefined,
      };
      const result = await orderTraceabilityService.getOrderTraceability(orderId, filters);
      res.json({ success: true, data: result });
    } catch (error: any) {
      res.status(404).json({ success: false, error: error.message });
    }
  };

  /**
   * Dedicated Bundle Deep Traceability & Lifecycle History
   */
  getBundleTraceability = async (req: Request, res: Response): Promise<void> => {
    try {
      const bundleId = Number(req.params.bundleId);
      const result = await orderTraceabilityService.getBundleTraceability(bundleId);
      res.json({ success: true, data: result });
    } catch (error: any) {
      res.status(404).json({ success: false, error: error.message });
    }
  };

  /**
   * Inline QC: Start or resume an inspection session
   */
  startQCSession = async (req: Request, res: Response): Promise<void> => {
    try {
      const orderId = Number(req.params.id);
      const result = await orderTraceabilityService.startQCSession(orderId, req.body);
      res.json({ success: true, data: result });
    } catch (error: any) {
      res.status(400).json({ success: false, error: error.message });
    }
  };

  /**
   * Inline QC: Submit inspection results with strict validation
   */
  submitQCInspection = async (req: Request, res: Response): Promise<void> => {
    try {
      const orderId = Number(req.params.id);
      const sessionId = String(req.body.sessionId);
      const result = await orderTraceabilityService.submitQCInspection(orderId, sessionId, req.body);
      res.json({ success: true, data: result });
    } catch (error: any) {
      res.status(400).json({ success: false, error: error.message });
    }
  };

  /**
   * Inline QC: Close inspection session
   */
  closeQCSession = async (req: Request, res: Response): Promise<void> => {
    try {
      const orderId = Number(req.params.id);
      const sessionId = String(req.body.sessionId);
      const result = await orderTraceabilityService.closeQCSession(orderId, sessionId);
      res.json({ success: true, data: result });
    } catch (error: any) {
      res.status(400).json({ success: false, error: error.message });
    }
  };

  /**
   * Authorized record correction with audit trail
   */
  applyCorrection = async (req: Request, res: Response): Promise<void> => {
    try {
      const orderId = Number(req.params.id);
      const result = await orderTraceabilityService.applyCorrection(orderId, req.body);
      res.json({ success: true, data: result });
    } catch (error: any) {
      res.status(400).json({ success: false, error: error.message });
    }
  };

  update = async (req: Request, res: Response): Promise<void> => {
    try {
      const validatedData = updateProductionOrderSchema.parse(req.body);
      const result = await this.service.update(Number(req.params.id), validatedData as any);
      res.json({ success: true, data: result });
    } catch (error: any) {
      res.status(400).json({ success: false, error: error.message });
    }
  };

  changeStatus = async (req: Request, res: Response): Promise<void> => {
    try {
      const { status } = updateProductionOrderStatusSchema.parse(req.body);
      const result = await this.service.changeStatus(Number(req.params.id), status);
      res.json({ success: true, data: result });
    } catch (error: any) {
      res.status(400).json({ success: false, error: error.message });
    }
  };

  delete = async (req: Request, res: Response): Promise<void> => {
    try {
      const result = await this.service.delete(Number(req.params.id));
      res.json({ success: true, data: result });
    } catch (error: any) {
      res.status(400).json({ success: false, error: error.message });
    }
  };
}

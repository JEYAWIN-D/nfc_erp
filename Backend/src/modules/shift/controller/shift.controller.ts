import { Request, Response } from "express";
import { ShiftService } from "../service/shift.service";
import {
  createShiftSchema,
  updateShiftSchema,
  changeShiftStatusSchema,
  createShiftScheduleSchema,
  updateShiftScheduleSchema,
  createShiftDowntimeSchema,
  resolveShiftDowntimeSchema,
  createShiftAlertSchema,
  resolveShiftAlertSchema,
  shiftHandoverSchema,
  acknowledgeShiftHandoverSchema,
  reallocateStaffSchema,
} from "../validation/shift.validation";

export class ShiftController {
  private service = new ShiftService();

  // ==========================================
  // SHIFT MASTER
  // ==========================================

  create = async (req: Request, res: Response) => {
    try {
      const data = createShiftSchema.parse(req.body);
      const shift = await this.service.create(data);
      res.status(201).json({ success: true, data: shift });
    } catch (err: any) {
      res.status(400).json({ success: false, message: err.message || "Failed to create shift" });
    }
  };

  getAll = async (req: Request, res: Response) => {
    try {
      const result = await this.service.getAll(req.query);
      res.status(200).json({ success: true, data: result.data, total: result.total, page: result.page, limit: result.limit });
    } catch (err: any) {
      res.status(400).json({ success: false, message: err.message || "Failed to fetch shifts" });
    }
  };

  getById = async (req: Request, res: Response) => {
    try {
      const shift = await this.service.getById(Number(req.params.id));
      res.status(200).json({ success: true, data: shift });
    } catch (err: any) {
      res.status(404).json({ success: false, message: err.message || "Shift not found" });
    }
  };

  update = async (req: Request, res: Response) => {
    try {
      const data = updateShiftSchema.parse(req.body);
      const shift = await this.service.update(Number(req.params.id), data);
      res.status(200).json({ success: true, data: shift });
    } catch (err: any) {
      res.status(400).json({ success: false, message: err.message || "Failed to update shift" });
    }
  };

  changeStatus = async (req: Request, res: Response) => {
    try {
      const { status } = changeShiftStatusSchema.parse(req.body);
      const shift = await this.service.changeStatus(Number(req.params.id), status);
      res.status(200).json({ success: true, data: shift });
    } catch (err: any) {
      res.status(400).json({ success: false, message: err.message || "Failed to change shift status" });
    }
  };

  delete = async (req: Request, res: Response) => {
    try {
      await this.service.delete(Number(req.params.id));
      res.status(200).json({ success: true, message: "Shift deleted successfully" });
    } catch (err: any) {
      res.status(400).json({ success: false, message: err.message || "Failed to delete shift" });
    }
  };

  // ==========================================
  // SHIFT HANDOVERS
  // ==========================================

  createHandover = async (req: Request, res: Response) => {
    try {
      const data = shiftHandoverSchema.parse(req.body);
      const handover = await this.service.createHandover(data);
      res.status(201).json({ success: true, data: handover });
    } catch (err: any) {
      res.status(400).json({ success: false, message: err.message || "Failed to create handover" });
    }
  };

  getHandovers = async (req: Request, res: Response) => {
    try {
      const handovers = await this.service.getHandovers(req.query);
      res.status(200).json({ success: true, data: handovers });
    } catch (err: any) {
      res.status(400).json({ success: false, message: err.message || "Failed to fetch handovers" });
    }
  };

  getHandoverById = async (req: Request, res: Response) => {
    try {
      const handover = await this.service.getHandoverById(Number(req.params.id));
      res.status(200).json({ success: true, data: handover });
    } catch (err: any) {
      res.status(404).json({ success: false, message: err.message || "Handover not found" });
    }
  };

  acknowledgeHandover = async (req: Request, res: Response) => {
    try {
      const data = acknowledgeShiftHandoverSchema.parse(req.body);
      const handover = await this.service.acknowledgeHandover(Number(req.params.id), data);
      res.status(200).json({ success: true, data: handover });
    } catch (err: any) {
      res.status(400).json({ success: false, message: err.message || "Failed to acknowledge handover" });
    }
  };

  // ==========================================
  // SHIFT SCHEDULES & ALLOCATIONS
  // ==========================================

  createSchedule = async (req: Request, res: Response) => {
    try {
      const data = createShiftScheduleSchema.parse(req.body);
      const schedule = await this.service.createSchedule(data);
      res.status(201).json({ success: true, data: schedule });
    } catch (err: any) {
      res.status(400).json({ success: false, message: err.message || "Failed to create schedule" });
    }
  };

  getSchedules = async (req: Request, res: Response) => {
    try {
      const schedules = await this.service.getSchedules(req.query);
      res.status(200).json({ success: true, data: schedules });
    } catch (err: any) {
      res.status(400).json({ success: false, message: err.message || "Failed to fetch schedules" });
    }
  };

  updateSchedule = async (req: Request, res: Response) => {
    try {
      const data = updateShiftScheduleSchema.parse(req.body);
      const schedule = await this.service.updateSchedule(Number(req.params.id), data);
      res.status(200).json({ success: true, data: schedule });
    } catch (err: any) {
      res.status(400).json({ success: false, message: err.message || "Failed to update schedule" });
    }
  };

  deleteSchedule = async (req: Request, res: Response) => {
    try {
      await this.service.deleteSchedule(Number(req.params.id));
      res.status(200).json({ success: true, message: "Schedule cancelled successfully" });
    } catch (err: any) {
      res.status(400).json({ success: false, message: err.message || "Failed to delete schedule" });
    }
  };

  // ==========================================
  // DOWNTIME TRACKING
  // ==========================================

  createDowntime = async (req: Request, res: Response) => {
    try {
      const data = createShiftDowntimeSchema.parse(req.body);
      const downtime = await this.service.createDowntime(data);
      res.status(201).json({ success: true, data: downtime });
    } catch (err: any) {
      res.status(400).json({ success: false, message: err.message || "Failed to log downtime" });
    }
  };

  getDowntimes = async (req: Request, res: Response) => {
    try {
      const downtimes = await this.service.getDowntimes(req.query);
      res.status(200).json({ success: true, data: downtimes });
    } catch (err: any) {
      res.status(400).json({ success: false, message: err.message || "Failed to fetch downtimes" });
    }
  };

  resolveDowntime = async (req: Request, res: Response) => {
    try {
      const data = resolveShiftDowntimeSchema.parse(req.body);
      const downtime = await this.service.resolveDowntime(Number(req.params.id), data);
      res.status(200).json({ success: true, data: downtime });
    } catch (err: any) {
      res.status(400).json({ success: false, message: err.message || "Failed to resolve downtime" });
    }
  };

  // ==========================================
  // ALERTS & EXCEPTIONS
  // ==========================================

  createAlert = async (req: Request, res: Response) => {
    try {
      const data = createShiftAlertSchema.parse(req.body);
      const alert = await this.service.createAlert(data);
      res.status(201).json({ success: true, data: alert });
    } catch (err: any) {
      res.status(400).json({ success: false, message: err.message || "Failed to create alert" });
    }
  };

  getAlerts = async (req: Request, res: Response) => {
    try {
      const alerts = await this.service.getAlerts(req.query);
      res.status(200).json({ success: true, data: alerts });
    } catch (err: any) {
      res.status(400).json({ success: false, message: err.message || "Failed to fetch alerts" });
    }
  };

  resolveAlert = async (req: Request, res: Response) => {
    try {
      const data = resolveShiftAlertSchema.parse(req.body);
      const alert = await this.service.resolveAlert(Number(req.params.id), data);
      res.status(200).json({ success: true, data: alert });
    } catch (err: any) {
      res.status(400).json({ success: false, message: err.message || "Failed to resolve alert" });
    }
  };

  // ==========================================
  // REAL-TIME MONITORING
  // ==========================================

  getMonitoringDashboard = async (req: Request, res: Response) => {
    try {
      const shiftId = req.query.shiftId ? Number(req.query.shiftId) : undefined;
      const date = req.query.date as string | undefined;
      const data = await this.service.getMonitoringDashboard(shiftId, date);
      res.status(200).json({ success: true, data });
    } catch (err: any) {
      res.status(400).json({ success: false, message: err.message || "Failed to fetch dashboard data" });
    }
  };

  getMonitoringHierarchy = async (req: Request, res: Response) => {
    try {
      const shiftId = req.query.shiftId ? Number(req.query.shiftId) : undefined;
      const data = await this.service.getMonitoringHierarchy(shiftId);
      res.status(200).json({ success: true, data });
    } catch (err: any) {
      res.status(400).json({ success: false, message: err.message || "Failed to fetch production hierarchy" });
    }
  };

  getMonitoringStaff = async (req: Request, res: Response) => {
    try {
      const shiftId = req.query.shiftId ? Number(req.query.shiftId) : undefined;
      const date = req.query.date as string | undefined;
      const data = await this.service.getMonitoringStaff(shiftId, date);
      res.status(200).json({ success: true, data });
    } catch (err: any) {
      res.status(400).json({ success: false, message: err.message || "Failed to fetch staff monitoring data" });
    }
  };

  reallocateStaff = async (req: Request, res: Response) => {
    try {
      const data = reallocateStaffSchema.parse(req.body);
      const result = await this.service.reallocateStaff(data);
      res.status(200).json({ success: true, data: result, message: "Worker successfully reallocated" });
    } catch (err: any) {
      res.status(400).json({ success: false, message: err.message || "Failed to reallocate worker" });
    }
  };

  getMonitoringBundles = async (req: Request, res: Response) => {
    try {
      const shiftId = req.query.shiftId ? Number(req.query.shiftId) : undefined;
      const productionOrderId = req.query.productionOrderId ? Number(req.query.productionOrderId) : undefined;
      const data = await this.service.getMonitoringBundles(shiftId, productionOrderId);
      res.status(200).json({ success: true, data });
    } catch (err: any) {
      res.status(400).json({ success: false, message: err.message || "Failed to fetch bundles monitoring data" });
    }
  };

  getMonitoringQC = async (req: Request, res: Response) => {
    try {
      const shiftId = req.query.shiftId ? Number(req.query.shiftId) : undefined;
      const date = req.query.date as string | undefined;
      const data = await this.service.getMonitoringQC(shiftId, date);
      res.status(200).json({ success: true, data });
    } catch (err: any) {
      res.status(400).json({ success: false, message: err.message || "Failed to fetch QC shift data" });
    }
  };

  getShiftSummaryReport = async (req: Request, res: Response) => {
    try {
      const shiftId = Number(req.params.id);
      const date = req.query.date as string | undefined;
      const data = await this.service.getShiftSummaryReport(shiftId, date);
      res.status(200).json({ success: true, data });
    } catch (err: any) {
      res.status(400).json({ success: false, message: err.message || "Failed to generate shift summary report" });
    }
  };
}

import { Request, Response } from 'express';
import { QCStaffService } from '../service/qc-staff.service';
import { createQCStaffSchema, updateQCStaffSchema } from '../validation/qc-staff.validation';

export class QCStaffController {
  private service = new QCStaffService();

  create = async (req: Request, res: Response) => {
    try {
      const data = createQCStaffSchema.parse(req.body);
      const staff = await this.service.create(data as any);
      return res.status(201).json({
        success: true,
        message: 'QC Staff created successfully',
        data: staff,
      });
    } catch (err: any) {
      return res.status(400).json({
        success: false,
        message: err.message || 'Failed to create QC Staff',
      });
    }
  };

  getAll = async (req: Request, res: Response) => {
    try {
      const staffList = await this.service.getAll(req.query as any);
      return res.status(200).json({
        success: true,
        data: staffList,
      });
    } catch (err: any) {
      return res.status(400).json({
        success: false,
        message: err.message || 'Failed to fetch QC Staff list',
      });
    }
  };

  getAvailable = async (req: Request, res: Response) => {
    try {
      const shiftId = req.query.shiftId ? Number(req.query.shiftId) : undefined;
      const staffList = await this.service.getAvailable(shiftId);
      return res.status(200).json({
        success: true,
        data: staffList,
      });
    } catch (err: any) {
      return res.status(400).json({
        success: false,
        message: err.message || 'Failed to fetch available QC Staff',
      });
    }
  };

  getById = async (req: Request, res: Response) => {
    try {
      const id = Number(req.params.id);
      const staff = await this.service.getById(id);
      return res.status(200).json({
        success: true,
        data: staff,
      });
    } catch (err: any) {
      return res.status(404).json({
        success: false,
        message: err.message || 'QC Staff not found',
      });
    }
  };

  update = async (req: Request, res: Response) => {
    try {
      const id = Number(req.params.id);
      const data = updateQCStaffSchema.parse(req.body);
      const staff = await this.service.update(id, data as any);
      return res.status(200).json({
        success: true,
        message: 'QC Staff updated successfully',
        data: staff,
      });
    } catch (err: any) {
      return res.status(400).json({
        success: false,
        message: err.message || 'Failed to update QC Staff',
      });
    }
  };

  updatePresence = async (req: Request, res: Response) => {
    try {
      const id = Number(req.params.id);
      const rawStatus = String(req.body?.attendanceStatus || '').toUpperCase();
      if (!['PRESENT', 'ON_LEAVE', 'ABSENT'].includes(rawStatus)) {
        return res.status(400).json({
          success: false,
          message: 'attendanceStatus must be PRESENT, ON_LEAVE, or ABSENT',
        });
      }
      const staff = await this.service.updatePresence(id, rawStatus as 'PRESENT' | 'ON_LEAVE' | 'ABSENT');
      return res.status(200).json({
        success: true,
        message: `QC Staff marked ${rawStatus}`,
        data: staff,
      });
    } catch (err: any) {
      return res.status(400).json({
        success: false,
        message: err.message || 'Failed to update QC Staff presence',
      });
    }
  };

  delete = async (req: Request, res: Response) => {
    try {
      const id = Number(req.params.id);
      await this.service.delete(id);
      return res.status(200).json({
        success: true,
        message: 'QC Staff deleted or deactivated successfully',
      });
    } catch (err: any) {
      return res.status(400).json({
        success: false,
        message: err.message || 'Failed to delete QC Staff',
      });
    }
  };

  getStats = async (_req: Request, res: Response) => {
    try {
      const stats = await this.service.getStats();
      return res.status(200).json({
        success: true,
        data: stats,
      });
    } catch (err: any) {
      return res.status(500).json({
        success: false,
        message: err.message || 'Failed to get QC Staff stats',
      });
    }
  };
}

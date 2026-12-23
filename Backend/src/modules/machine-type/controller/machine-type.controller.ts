import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { MachineTypeService } from '../service/machine-type.service';

const createMachineTypeSchema = z.object({
  code: z.string().trim().min(1, 'Machine type code is required').max(50),
  name: z.string().trim().min(1, 'Machine type name is required').max(100),
  description: z.string().trim().max(255).optional().nullable(),
  status: z.enum(['ACTIVE', 'INACTIVE']).optional(),
});

const updateMachineTypeSchema = createMachineTypeSchema.partial();

export class MachineTypeController {
  private service = new MachineTypeService();

  getAll = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const records = await this.service.getAll();
      res.status(200).json({ success: true, data: records });
    } catch (error) {
      next(error);
    }
  };

  getById = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ success: false, message: 'Invalid machine type ID' });
      }
      const record = await this.service.getById(id);
      res.status(200).json({ success: true, data: record });
    } catch (error) {
      next(error);
    }
  };

  create = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = createMachineTypeSchema.parse(req.body);
      const record = await this.service.create(data);
      res.status(201).json({ success: true, data: record });
    } catch (error) {
      next(error);
    }
  };

  update = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ success: false, message: 'Invalid machine type ID' });
      }
      const data = updateMachineTypeSchema.parse(req.body);
      const record = await this.service.update(id, data);
      res.status(200).json({ success: true, data: record });
    } catch (error) {
      next(error);
    }
  };

  delete = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ success: false, message: 'Invalid machine type ID' });
      }
      await this.service.delete(id);
      res.status(200).json({ success: true, message: "Deleted successfully" });
    } catch (error) {
      next(error);
    }
  };
}

import { Request, Response } from "express";
import { planningService } from "../service/planning.service";
import {
  CreateTaskSchema,
  UpdateTaskSchema,
  PublishPlanSchema,
  SplitTaskSchema,
  TransferTaskSchema,
  CompleteTaskSchema,
  ReopenTaskSchema
} from "../dto/planning.dto";

export class PlanningController {
  async getDashboardMetrics(req: Request, res: Response) {
    try {
      const metrics = await planningService.getDashboardMetrics();
      res.json(metrics);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  async getAllTasks(req: Request, res: Response) {
    try {
      const tasks = await planningService.getAllTasks(req.query);
      res.json(tasks);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  async getTaskById(req: Request, res: Response) {
    try {
      const task = await planningService.getTaskById(Number(req.params.id));
      if (!task) return res.status(404).json({ error: "Task not found" });
      res.json(task);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  async createTask(req: Request, res: Response) {
    try {
      const parsedData = CreateTaskSchema.parse(req.body);
      const task = await planningService.createTask(parsedData);
      res.status(201).json(task);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }

  async updateTask(req: Request, res: Response) {
    try {
      const parsedData = UpdateTaskSchema.parse(req.body);
      const task = await planningService.updateTask(Number(req.params.id), parsedData);
      res.json(task);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }

  async deleteTask(req: Request, res: Response) {
    try {
      const reason = (req.body?.reason || req.query?.reason) as string | undefined;
      const result = await planningService.deleteTask(Number(req.params.id), reason);
      res.json(result);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }

  async splitTask(req: Request, res: Response) {
    try {
      const { splitQuantity, targetMachineId, targetWorkerId, targetShiftId, reason } = SplitTaskSchema.parse(req.body);
      const result = await planningService.splitTask(
        Number(req.params.id),
        splitQuantity,
        targetMachineId,
        targetWorkerId,
        targetShiftId,
        reason
      );
      res.json(result);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }

  async transferTask(req: Request, res: Response) {
    try {
      const { machineId, workerId, shiftId, reason } = TransferTaskSchema.parse(req.body);
      const result = await planningService.transferTask(
        Number(req.params.id),
        machineId,
        workerId,
        shiftId,
        reason
      );
      res.json(result);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }

  async completeTask(req: Request, res: Response) {
    try {
      const { completedQuantity, remarks } = CompleteTaskSchema.parse(req.body);
      const result = await planningService.completeTask(
        Number(req.params.id),
        completedQuantity,
        remarks
      );
      res.json(result);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }

  async reopenTask(req: Request, res: Response) {
    try {
      const { reason } = ReopenTaskSchema.parse(req.body);
      const result = await planningService.reopenTask(Number(req.params.id), reason);
      res.json(result);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }

  async getAllocationHistory(req: Request, res: Response) {
    try {
      const orderId = req.params.orderId ? Number(req.params.orderId) : (req.query.orderId ? Number(req.query.orderId) : undefined);
      const logs = await planningService.getAllocationHistory(orderId);
      res.json(logs);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  async getResourceAvailability(req: Request, res: Response) {
    try {
      const resources = await planningService.getResourceAvailability();
      res.json(resources);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  async runAutoScheduler(req: Request, res: Response) {
    try {
      const result = await planningService.runAutoScheduler(Number(req.params.id));
      res.json(result);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  async publishPlan(req: Request, res: Response) {
    try {
      const parsedData = PublishPlanSchema.parse(req.body);
      const result = await planningService.publishPlan(parsedData);
      res.status(201).json(result);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }

  async getHistory(req: Request, res: Response) {
    try {
      const result = await planningService.getHistory();
      res.json(result);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  async getOpenBundles(req: Request, res: Response) {
    try {
      const operationId = Number(req.params.id);
      const result = await planningService.getOpenBundlesForOperation(operationId);
      res.json(result);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  async getTerminals(req: Request, res: Response) {
    try {
      const result = await planningService.getTerminals();
      res.json(result);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
}

export const planningController = new PlanningController();

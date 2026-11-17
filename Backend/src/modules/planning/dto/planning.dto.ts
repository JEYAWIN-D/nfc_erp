import { z } from "zod";
import { TaskStatus } from "@prisma/client";

export const CreateTaskSchema = z.object({
  productionOrderId: z.number(),
  bundleId: z.number().optional(),
  operationId: z.number(),
  departmentId: z.number(),
  machineId: z.number().optional(),
  workerId: z.number().optional(),
  shiftId: z.number().optional(),
  priority: z.number().default(0),
  estimatedTime: z.number(),
  targetQuantity: z.number(),
  supervisor: z.string().optional(),
  remarks: z.string().optional(),
});

export type CreateTaskDTO = z.infer<typeof CreateTaskSchema>;

export const UpdateTaskSchema = z.object({
  status: z.nativeEnum(TaskStatus).optional(),
  targetQuantity: z.number().int().positive().optional(),
  completedQuantity: z.number().int().min(0).optional(),
  operationId: z.number().optional(),
  departmentId: z.number().optional(),
  machineId: z.number().nullable().optional(),
  workerId: z.number().nullable().optional(),
  shiftId: z.number().nullable().optional(),
  priority: z.number().optional(),
  estimatedTime: z.number().optional(),
  supervisor: z.string().nullable().optional(),
  remarks: z.string().nullable().optional(),
});

export type UpdateTaskDTO = z.infer<typeof UpdateTaskSchema>;

export const SplitTaskSchema = z.object({
  splitQuantity: z.number().int().positive(),
  targetMachineId: z.number().nullable().optional(),
  targetWorkerId: z.number().nullable().optional(),
  targetShiftId: z.number().nullable().optional(),
  reason: z.string().optional(),
});

export type SplitTaskDTO = z.infer<typeof SplitTaskSchema>;

export const TransferTaskSchema = z.object({
  machineId: z.number().nullable().optional(),
  workerId: z.number().nullable().optional(),
  shiftId: z.number().nullable().optional(),
  reason: z.string().min(1, "Reason for transfer is required"),
});

export type TransferTaskDTO = z.infer<typeof TransferTaskSchema>;

export const CompleteTaskSchema = z.object({
  completedQuantity: z.number().int().min(0).optional(),
  remarks: z.string().optional(),
});

export type CompleteTaskDTO = z.infer<typeof CompleteTaskSchema>;

export const ReopenTaskSchema = z.object({
  reason: z.string().min(1, "Reason for reopening is required"),
});

export type ReopenTaskDTO = z.infer<typeof ReopenTaskSchema>;

export const PublishPlanSchema = z.object({
  productionOrderId: z.number(),
  bundles: z.array(z.object({
    quantity: z.number().int().positive()
  })),
  assignments: z.array(z.object({
    operationId: z.number(),
    workerId: z.number(),
    machineId: z.number(),
    shiftId: z.number().nullable().optional(),
    roomId: z.number().nullable().optional(),
    rowIndex: z.number().nullable().optional(),
    positionIndex: z.number().nullable().optional()
  })),
  operations: z.array(z.number()).optional(),
  operationOrder: z.array(z.object({
    operationId: z.number(),
    stepOrder: z.number()
  })).optional()
});

export type PublishPlanDTO = z.infer<typeof PublishPlanSchema>;

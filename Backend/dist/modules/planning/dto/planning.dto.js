"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PublishPlanSchema = exports.ReopenTaskSchema = exports.CompleteTaskSchema = exports.TransferTaskSchema = exports.SplitTaskSchema = exports.UpdateTaskSchema = exports.CreateTaskSchema = void 0;
const zod_1 = require("zod");
const client_1 = require("@prisma/client");
exports.CreateTaskSchema = zod_1.z.object({
    productionOrderId: zod_1.z.number(),
    bundleId: zod_1.z.number().optional(),
    operationId: zod_1.z.number(),
    departmentId: zod_1.z.number(),
    machineId: zod_1.z.number().optional(),
    workerId: zod_1.z.number().optional(),
    shiftId: zod_1.z.number().optional(),
    priority: zod_1.z.number().default(0),
    estimatedTime: zod_1.z.number(),
    targetQuantity: zod_1.z.number(),
    supervisor: zod_1.z.string().optional(),
    remarks: zod_1.z.string().optional(),
});
exports.UpdateTaskSchema = zod_1.z.object({
    status: zod_1.z.nativeEnum(client_1.TaskStatus).optional(),
    targetQuantity: zod_1.z.number().int().positive().optional(),
    completedQuantity: zod_1.z.number().int().min(0).optional(),
    operationId: zod_1.z.number().optional(),
    departmentId: zod_1.z.number().optional(),
    machineId: zod_1.z.number().nullable().optional(),
    workerId: zod_1.z.number().nullable().optional(),
    shiftId: zod_1.z.number().nullable().optional(),
    priority: zod_1.z.number().optional(),
    estimatedTime: zod_1.z.number().optional(),
    supervisor: zod_1.z.string().nullable().optional(),
    remarks: zod_1.z.string().nullable().optional(),
});
exports.SplitTaskSchema = zod_1.z.object({
    splitQuantity: zod_1.z.number().int().positive(),
    targetMachineId: zod_1.z.number().nullable().optional(),
    targetWorkerId: zod_1.z.number().nullable().optional(),
    targetShiftId: zod_1.z.number().nullable().optional(),
    reason: zod_1.z.string().optional(),
});
exports.TransferTaskSchema = zod_1.z.object({
    machineId: zod_1.z.number().nullable().optional(),
    workerId: zod_1.z.number().nullable().optional(),
    shiftId: zod_1.z.number().nullable().optional(),
    reason: zod_1.z.string().min(1, "Reason for transfer is required"),
});
exports.CompleteTaskSchema = zod_1.z.object({
    completedQuantity: zod_1.z.number().int().min(0).optional(),
    remarks: zod_1.z.string().optional(),
});
exports.ReopenTaskSchema = zod_1.z.object({
    reason: zod_1.z.string().min(1, "Reason for reopening is required"),
});
exports.PublishPlanSchema = zod_1.z.object({
    productionOrderId: zod_1.z.number(),
    bundles: zod_1.z.array(zod_1.z.object({
        quantity: zod_1.z.number().int().positive()
    })),
    assignments: zod_1.z.array(zod_1.z.object({
        operationId: zod_1.z.number(),
        workerId: zod_1.z.number(),
        machineId: zod_1.z.number(),
        shiftId: zod_1.z.number().nullable().optional(),
        roomId: zod_1.z.number().nullable().optional(),
        rowIndex: zod_1.z.number().nullable().optional(),
        positionIndex: zod_1.z.number().nullable().optional()
    })),
    operations: zod_1.z.array(zod_1.z.number()).optional(),
    operationOrder: zod_1.z.array(zod_1.z.object({
        operationId: zod_1.z.number(),
        stepOrder: zod_1.z.number()
    })).optional()
});

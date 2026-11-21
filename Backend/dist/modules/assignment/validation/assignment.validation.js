"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.releaseAssignmentSchema = exports.updateAssignmentSchema = exports.createAssignmentSchema = void 0;
const zod_1 = require("zod");
const idField = (name) => zod_1.z.union([
    zod_1.z.number().int().positive(`${name} must be a positive number`),
    zod_1.z.string().min(1, `${name} is required`),
]);
exports.createAssignmentSchema = zod_1.z.object({
    workerId: idField("Worker ID"),
    machineId: idField("Machine ID"),
    operationId: idField("Operation ID"),
    shiftId: idField("Shift ID"),
    assignedBy: zod_1.z.string().optional().nullable(),
    remarks: zod_1.z.string().optional().nullable(),
});
exports.updateAssignmentSchema = zod_1.z.object({
    assignedBy: zod_1.z.string().optional(),
    remarks: zod_1.z.string().optional(),
});
exports.releaseAssignmentSchema = zod_1.z.object({
// Optionally accept something if needed, currently we just release
});

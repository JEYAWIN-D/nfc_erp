import { z } from "zod";
import { AssignmentStatus } from "@prisma/client";

const idField = (name: string) =>
  z.union([
    z.number().int().positive(`${name} must be a positive number`),
    z.string().min(1, `${name} is required`),
  ]);

export const createAssignmentSchema = z.object({
  workerId: idField("Worker ID"),
  machineId: idField("Machine ID"),
  operationId: idField("Operation ID"),
  shiftId: idField("Shift ID"),
  assignedBy: z.string().optional().nullable(),
  remarks: z.string().optional().nullable(),
});

export const updateAssignmentSchema = z.object({
  assignedBy: z.string().optional(),
  remarks: z.string().optional(),
});

export const releaseAssignmentSchema = z.object({
  // Optionally accept something if needed, currently we just release
});

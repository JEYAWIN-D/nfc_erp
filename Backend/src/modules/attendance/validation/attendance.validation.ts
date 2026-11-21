import { z } from "zod";
import { AttendanceType } from "@prisma/client";

export const tapAttendanceSchema = z.object({
  workerId: z.number().int().positive("Worker ID is required"),
  terminalId: z.number().int().positive("Terminal ID is required"),
  attendanceType: z.nativeEnum(AttendanceType, { message: "AttendanceType (IN/OUT) is required" }),
});

export const manualAttendanceSchema = z.object({
  workerId: z.union([z.number().int().positive(), z.string().min(1)]),
  attendanceType: z.enum(["IN", "OUT"]).default("IN"),
  tapTime: z.string().optional(),
  shiftId: z.union([z.number().int().positive(), z.string().min(1)]).optional(),
  machineId: z.union([z.number().int().positive(), z.string().min(1)]).optional(),
  remarks: z.string().optional(),
});

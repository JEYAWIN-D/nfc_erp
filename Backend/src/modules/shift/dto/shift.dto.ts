import { z } from "zod";
import {
  createShiftSchema,
  updateShiftSchema,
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

export type CreateShiftDto = z.infer<typeof createShiftSchema>;
export type UpdateShiftDto = z.infer<typeof updateShiftSchema>;
export type CreateShiftScheduleDto = z.infer<typeof createShiftScheduleSchema>;
export type UpdateShiftScheduleDto = z.infer<typeof updateShiftScheduleSchema>;
export type CreateShiftDowntimeDto = z.infer<typeof createShiftDowntimeSchema>;
export type ResolveShiftDowntimeDto = z.infer<typeof resolveShiftDowntimeSchema>;
export type CreateShiftAlertDto = z.infer<typeof createShiftAlertSchema>;
export type ResolveShiftAlertDto = z.infer<typeof resolveShiftAlertSchema>;
export type ShiftHandoverDto = z.infer<typeof shiftHandoverSchema>;
export type AcknowledgeShiftHandoverDto = z.infer<typeof acknowledgeShiftHandoverSchema>;
export type ReallocateStaffDto = z.infer<typeof reallocateStaffSchema>;

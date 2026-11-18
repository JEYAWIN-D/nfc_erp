import { z } from "zod";
import { RecordStatus } from "@prisma/client";

// Regex for HH:mm
const timeRegex = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/;

export const createShiftSchema = z.object({
  shiftCode: z.string().min(1, "Shift Code is required"),
  shiftName: z.string().min(1, "Shift Name is required"),
  startTime: z.string().regex(timeRegex, "Start time must be in HH:mm format"),
  endTime: z.string().regex(timeRegex, "End time must be in HH:mm format"),
  breakStart: z.string().regex(timeRegex, "Break start must be in HH:mm format").optional().nullable(),
  breakEnd: z.string().regex(timeRegex, "Break end must be in HH:mm format").optional().nullable(),
  lunchStart: z.string().regex(timeRegex, "Lunch start must be in HH:mm format").optional().nullable(),
  lunchEnd: z.string().regex(timeRegex, "Lunch end must be in HH:mm format").optional().nullable(),
  gracePeriodMinutes: z.number().int().min(0).optional(),
  actualWorkingHours: z.number().min(0).optional().nullable(),
  overtimeEnabled: z.boolean().optional(),
  overtimeThresholdMinutes: z.number().int().min(0).optional(),
  factoryName: z.string().optional(),
  unitName: z.string().optional(),
  hallName: z.string().optional().nullable(),
  floorId: z.number().int().optional().nullable(),
  weeklyHolidays: z.array(z.string()).optional().nullable(),
  workingDays: z.array(z.string()).optional().nullable(),
  shiftSupervisor: z.string().optional().nullable(),
  isOvernight: z.boolean().optional(),
  status: z.nativeEnum(RecordStatus).optional(),
}).refine(data => {
  if ((data.breakStart && !data.breakEnd) || (!data.breakStart && data.breakEnd)) {
    return false;
  }
  return true;
}, {
  message: "Both breakStart and breakEnd must be provided together",
  path: ["breakStart"],
});

export const updateShiftSchema = z.object({
  shiftName: z.string().min(1).optional(),
  startTime: z.string().regex(timeRegex).optional(),
  endTime: z.string().regex(timeRegex).optional(),
  breakStart: z.string().regex(timeRegex).optional().nullable(),
  breakEnd: z.string().regex(timeRegex).optional().nullable(),
  lunchStart: z.string().regex(timeRegex).optional().nullable(),
  lunchEnd: z.string().regex(timeRegex).optional().nullable(),
  gracePeriodMinutes: z.number().int().min(0).optional(),
  actualWorkingHours: z.number().min(0).optional().nullable(),
  overtimeEnabled: z.boolean().optional(),
  overtimeThresholdMinutes: z.number().int().min(0).optional(),
  factoryName: z.string().optional(),
  unitName: z.string().optional(),
  hallName: z.string().optional().nullable(),
  floorId: z.number().int().optional().nullable(),
  weeklyHolidays: z.array(z.string()).optional().nullable(),
  workingDays: z.array(z.string()).optional().nullable(),
  shiftSupervisor: z.string().optional().nullable(),
  isOvernight: z.boolean().optional(),
}).refine(data => {
  if (data.breakStart === null || data.breakEnd === null) return true;
  if ((data.breakStart && !data.breakEnd) || (!data.breakStart && data.breakEnd)) {
    return false;
  }
  return true;
}, {
  message: "Both breakStart and breakEnd must be provided together",
  path: ["breakStart"],
});

export const changeShiftStatusSchema = z.object({
  status: z.nativeEnum(RecordStatus, { message: "Status is required" }),
});

export const createShiftScheduleSchema = z.object({
  productionOrderId: z.number().int().positive("Production Order is required"),
  shiftId: z.number().int().positive("Shift is required"),
  scheduleDate: z.string().optional(),
  endDate: z.string().optional().nullable(),
  recurrence: z.enum(["ONCE", "DAILY", "WEEKLY", "ALTERNATING"]).default("ONCE"),
  factoryName: z.string().default("Main Factory"),
  unitName: z.string().default("Unit 1"),
  floorId: z.number().int().optional().nullable(),
  hallName: z.string().optional().nullable(),
  productionRow: z.string().optional().nullable(),
  targetQuantity: z.number().int().min(0).default(0),
  assignedSupervisor: z.string().optional().nullable(),
  remarks: z.string().optional().nullable(),
});

export const updateShiftScheduleSchema = createShiftScheduleSchema.partial().extend({
  status: z.enum(["SCHEDULED", "RUNNING", "COMPLETED", "CANCELLED", "TRANSFERRED"]).optional(),
  completedQuantity: z.number().int().min(0).optional(),
});

export const createShiftDowntimeSchema = z.object({
  machineId: z.number().int().positive("Machine is required"),
  shiftId: z.number().int().positive("Shift is required"),
  productionOrderId: z.number().int().optional().nullable(),
  downtimeType: z.enum(["BREAKDOWN", "MAINTENANCE", "IDLE", "SHIFT_CHANGE", "POWER_FAILURE", "MATERIAL_SHORTAGE", "OTHER"]).default("BREAKDOWN"),
  reason: z.string().min(1, "Reason is required"),
  startTime: z.string().optional(),
  reportedBy: z.string().min(1, "Reported by name is required"),
  correctiveAction: z.string().optional().nullable(),
});

export const resolveShiftDowntimeSchema = z.object({
  endTime: z.string().optional(),
  correctiveAction: z.string().min(1, "Corrective action is required"),
});

export const createShiftAlertSchema = z.object({
  shiftId: z.number().int().optional().nullable(),
  productionOrderId: z.number().int().optional().nullable(),
  machineId: z.number().int().optional().nullable(),
  workerId: z.number().int().optional().nullable(),
  alertType: z.enum([
    "TARGET_MISSED",
    "WORKER_ABSENT",
    "MACHINE_BREAKDOWN",
    "DELAYED_START",
    "BUNDLE_PENDING",
    "QC_THRESHOLD_EXCEEDED",
    "MATERIAL_SHORTAGE",
    "HANDOVER_MISSING",
    "SCHEDULE_CONFLICT",
    "STOPPAGE"
  ]),
  severity: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]).default("MEDIUM"),
  title: z.string().min(1, "Title is required"),
  message: z.string().min(1, "Message is required"),
  responsiblePerson: z.string().optional().nullable(),
});

export const resolveShiftAlertSchema = z.object({
  resolutionNotes: z.string().min(1, "Resolution notes are required"),
  resolvedBy: z.string().optional().nullable(),
});

export const shiftHandoverSchema = z.object({
  shiftId: z.number().int().positive("Shift ID is required"),
  fromShiftId: z.number().int().optional().nullable(),
  toShiftId: z.number().int().optional().nullable(),
  productionOrderId: z.number().int().optional().nullable(),
  handoverDate: z.string().optional(),
  completedUnits: z.number().int().min(0).default(0),
  completedBundles: z.number().int().min(0).default(0),
  pendingBundles: z.number().int().min(0).default(0),
  qcVerifiedBundles: z.number().int().min(0).default(0),
  defectiveBundles: z.number().int().min(0).default(0),
  activeMachines: z.number().int().min(0).default(0),
  totalStaffPresent: z.number().int().min(0).default(0),
  outgoingSupervisor: z.string().min(1, "Outgoing supervisor is required"),
  incomingSupervisor: z.string().optional().nullable(),
  handoverNotes: z.string().optional().nullable(),
  machineStatusNotes: z.string().optional().nullable(),
  pendingBundlesData: z.any().optional().nullable(),
  breakdownNotes: z.string().optional().nullable(),
  absenteeismNotes: z.string().optional().nullable(),
  qcIssuesNotes: z.string().optional().nullable(),
  materialShortages: z.string().optional().nullable(),
  delaysNotes: z.string().optional().nullable(),
  workTransferred: z.string().optional().nullable(),
  nextShiftTargets: z.string().optional().nullable(),
  status: z.enum(["PENDING", "ACKNOWLEDGED", "COMPLETED"]).default("PENDING"),
});

export const acknowledgeShiftHandoverSchema = z.object({
  incomingSupervisor: z.string().min(1, "Incoming supervisor name is required"),
  notes: z.string().optional().nullable(),
});

export const reallocateStaffSchema = z.object({
  workerId: z.number().int().positive("Worker is required"),
  targetShiftId: z.number().int().positive("Target shift is required"),
  targetMachineId: z.number().int().optional().nullable(),
  targetOperationId: z.number().int().optional().nullable(),
  reason: z.string().min(1, "Reason is required"),
  authorizedBy: z.string().optional().nullable(),
});

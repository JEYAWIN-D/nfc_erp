"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.reallocateStaffSchema = exports.acknowledgeShiftHandoverSchema = exports.shiftHandoverSchema = exports.resolveShiftAlertSchema = exports.createShiftAlertSchema = exports.resolveShiftDowntimeSchema = exports.createShiftDowntimeSchema = exports.updateShiftScheduleSchema = exports.createShiftScheduleSchema = exports.changeShiftStatusSchema = exports.updateShiftSchema = exports.createShiftSchema = void 0;
const zod_1 = require("zod");
const client_1 = require("@prisma/client");
// Regex for HH:mm
const timeRegex = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/;
exports.createShiftSchema = zod_1.z.object({
    shiftCode: zod_1.z.string().min(1, "Shift Code is required"),
    shiftName: zod_1.z.string().min(1, "Shift Name is required"),
    startTime: zod_1.z.string().regex(timeRegex, "Start time must be in HH:mm format"),
    endTime: zod_1.z.string().regex(timeRegex, "End time must be in HH:mm format"),
    breakStart: zod_1.z.string().regex(timeRegex, "Break start must be in HH:mm format").optional().nullable(),
    breakEnd: zod_1.z.string().regex(timeRegex, "Break end must be in HH:mm format").optional().nullable(),
    lunchStart: zod_1.z.string().regex(timeRegex, "Lunch start must be in HH:mm format").optional().nullable(),
    lunchEnd: zod_1.z.string().regex(timeRegex, "Lunch end must be in HH:mm format").optional().nullable(),
    gracePeriodMinutes: zod_1.z.number().int().min(0).optional(),
    actualWorkingHours: zod_1.z.number().min(0).optional().nullable(),
    overtimeEnabled: zod_1.z.boolean().optional(),
    overtimeThresholdMinutes: zod_1.z.number().int().min(0).optional(),
    factoryName: zod_1.z.string().optional(),
    unitName: zod_1.z.string().optional(),
    hallName: zod_1.z.string().optional().nullable(),
    floorId: zod_1.z.number().int().optional().nullable(),
    weeklyHolidays: zod_1.z.array(zod_1.z.string()).optional().nullable(),
    workingDays: zod_1.z.array(zod_1.z.string()).optional().nullable(),
    shiftSupervisor: zod_1.z.string().optional().nullable(),
    isOvernight: zod_1.z.boolean().optional(),
    status: zod_1.z.nativeEnum(client_1.RecordStatus).optional(),
}).refine(data => {
    if ((data.breakStart && !data.breakEnd) || (!data.breakStart && data.breakEnd)) {
        return false;
    }
    return true;
}, {
    message: "Both breakStart and breakEnd must be provided together",
    path: ["breakStart"],
});
exports.updateShiftSchema = zod_1.z.object({
    shiftName: zod_1.z.string().min(1).optional(),
    startTime: zod_1.z.string().regex(timeRegex).optional(),
    endTime: zod_1.z.string().regex(timeRegex).optional(),
    breakStart: zod_1.z.string().regex(timeRegex).optional().nullable(),
    breakEnd: zod_1.z.string().regex(timeRegex).optional().nullable(),
    lunchStart: zod_1.z.string().regex(timeRegex).optional().nullable(),
    lunchEnd: zod_1.z.string().regex(timeRegex).optional().nullable(),
    gracePeriodMinutes: zod_1.z.number().int().min(0).optional(),
    actualWorkingHours: zod_1.z.number().min(0).optional().nullable(),
    overtimeEnabled: zod_1.z.boolean().optional(),
    overtimeThresholdMinutes: zod_1.z.number().int().min(0).optional(),
    factoryName: zod_1.z.string().optional(),
    unitName: zod_1.z.string().optional(),
    hallName: zod_1.z.string().optional().nullable(),
    floorId: zod_1.z.number().int().optional().nullable(),
    weeklyHolidays: zod_1.z.array(zod_1.z.string()).optional().nullable(),
    workingDays: zod_1.z.array(zod_1.z.string()).optional().nullable(),
    shiftSupervisor: zod_1.z.string().optional().nullable(),
    isOvernight: zod_1.z.boolean().optional(),
}).refine(data => {
    if (data.breakStart === null || data.breakEnd === null)
        return true;
    if ((data.breakStart && !data.breakEnd) || (!data.breakStart && data.breakEnd)) {
        return false;
    }
    return true;
}, {
    message: "Both breakStart and breakEnd must be provided together",
    path: ["breakStart"],
});
exports.changeShiftStatusSchema = zod_1.z.object({
    status: zod_1.z.nativeEnum(client_1.RecordStatus, { message: "Status is required" }),
});
exports.createShiftScheduleSchema = zod_1.z.object({
    productionOrderId: zod_1.z.number().int().positive("Production Order is required"),
    shiftId: zod_1.z.number().int().positive("Shift is required"),
    scheduleDate: zod_1.z.string().optional(),
    endDate: zod_1.z.string().optional().nullable(),
    recurrence: zod_1.z.enum(["ONCE", "DAILY", "WEEKLY", "ALTERNATING"]).default("ONCE"),
    factoryName: zod_1.z.string().default("Main Factory"),
    unitName: zod_1.z.string().default("Unit 1"),
    floorId: zod_1.z.number().int().optional().nullable(),
    hallName: zod_1.z.string().optional().nullable(),
    productionRow: zod_1.z.string().optional().nullable(),
    targetQuantity: zod_1.z.number().int().min(0).default(0),
    assignedSupervisor: zod_1.z.string().optional().nullable(),
    remarks: zod_1.z.string().optional().nullable(),
});
exports.updateShiftScheduleSchema = exports.createShiftScheduleSchema.partial().extend({
    status: zod_1.z.enum(["SCHEDULED", "RUNNING", "COMPLETED", "CANCELLED", "TRANSFERRED"]).optional(),
    completedQuantity: zod_1.z.number().int().min(0).optional(),
});
exports.createShiftDowntimeSchema = zod_1.z.object({
    machineId: zod_1.z.number().int().positive("Machine is required"),
    shiftId: zod_1.z.number().int().positive("Shift is required"),
    productionOrderId: zod_1.z.number().int().optional().nullable(),
    downtimeType: zod_1.z.enum(["BREAKDOWN", "MAINTENANCE", "IDLE", "SHIFT_CHANGE", "POWER_FAILURE", "MATERIAL_SHORTAGE", "OTHER"]).default("BREAKDOWN"),
    reason: zod_1.z.string().min(1, "Reason is required"),
    startTime: zod_1.z.string().optional(),
    reportedBy: zod_1.z.string().min(1, "Reported by name is required"),
    correctiveAction: zod_1.z.string().optional().nullable(),
});
exports.resolveShiftDowntimeSchema = zod_1.z.object({
    endTime: zod_1.z.string().optional(),
    correctiveAction: zod_1.z.string().min(1, "Corrective action is required"),
});
exports.createShiftAlertSchema = zod_1.z.object({
    shiftId: zod_1.z.number().int().optional().nullable(),
    productionOrderId: zod_1.z.number().int().optional().nullable(),
    machineId: zod_1.z.number().int().optional().nullable(),
    workerId: zod_1.z.number().int().optional().nullable(),
    alertType: zod_1.z.enum([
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
    severity: zod_1.z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]).default("MEDIUM"),
    title: zod_1.z.string().min(1, "Title is required"),
    message: zod_1.z.string().min(1, "Message is required"),
    responsiblePerson: zod_1.z.string().optional().nullable(),
});
exports.resolveShiftAlertSchema = zod_1.z.object({
    resolutionNotes: zod_1.z.string().min(1, "Resolution notes are required"),
    resolvedBy: zod_1.z.string().optional().nullable(),
});
exports.shiftHandoverSchema = zod_1.z.object({
    shiftId: zod_1.z.number().int().positive("Shift ID is required"),
    fromShiftId: zod_1.z.number().int().optional().nullable(),
    toShiftId: zod_1.z.number().int().optional().nullable(),
    productionOrderId: zod_1.z.number().int().optional().nullable(),
    handoverDate: zod_1.z.string().optional(),
    completedUnits: zod_1.z.number().int().min(0).default(0),
    completedBundles: zod_1.z.number().int().min(0).default(0),
    pendingBundles: zod_1.z.number().int().min(0).default(0),
    qcVerifiedBundles: zod_1.z.number().int().min(0).default(0),
    defectiveBundles: zod_1.z.number().int().min(0).default(0),
    activeMachines: zod_1.z.number().int().min(0).default(0),
    totalStaffPresent: zod_1.z.number().int().min(0).default(0),
    outgoingSupervisor: zod_1.z.string().min(1, "Outgoing supervisor is required"),
    incomingSupervisor: zod_1.z.string().optional().nullable(),
    handoverNotes: zod_1.z.string().optional().nullable(),
    machineStatusNotes: zod_1.z.string().optional().nullable(),
    pendingBundlesData: zod_1.z.any().optional().nullable(),
    breakdownNotes: zod_1.z.string().optional().nullable(),
    absenteeismNotes: zod_1.z.string().optional().nullable(),
    qcIssuesNotes: zod_1.z.string().optional().nullable(),
    materialShortages: zod_1.z.string().optional().nullable(),
    delaysNotes: zod_1.z.string().optional().nullable(),
    workTransferred: zod_1.z.string().optional().nullable(),
    nextShiftTargets: zod_1.z.string().optional().nullable(),
    status: zod_1.z.enum(["PENDING", "ACKNOWLEDGED", "COMPLETED"]).default("PENDING"),
});
exports.acknowledgeShiftHandoverSchema = zod_1.z.object({
    incomingSupervisor: zod_1.z.string().min(1, "Incoming supervisor name is required"),
    notes: zod_1.z.string().optional().nullable(),
});
exports.reallocateStaffSchema = zod_1.z.object({
    workerId: zod_1.z.number().int().positive("Worker is required"),
    targetShiftId: zod_1.z.number().int().positive("Target shift is required"),
    targetMachineId: zod_1.z.number().int().optional().nullable(),
    targetOperationId: zod_1.z.number().int().optional().nullable(),
    reason: zod_1.z.string().min(1, "Reason is required"),
    authorizedBy: zod_1.z.string().optional().nullable(),
});

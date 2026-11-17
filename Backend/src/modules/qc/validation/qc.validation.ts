import { z } from 'zod';

export const QCStaffAllocationSchema = z.object({
  productionOrderId: z.number().int().positive(),
  qcStaffId: z.number().int().positive(),
  shiftId: z.number().int().positive().optional().nullable(),
  startDate: z.string().or(z.date()).optional(),
  endDate: z.string().or(z.date()).optional().nullable(),
  status: z.enum(['ACTIVE', 'INACTIVE']).optional().default('ACTIVE'),
  unitName: z.string().optional().nullable(),
  floorId: z.number().int().positive().optional().nullable(),
  roomId: z.number().int().positive().optional().nullable(),
  machineArea: z.string().optional().nullable(),
  positions: z.array(z.string()).optional().default([]),
  responsibilities: z.array(z.string()).optional().default(['INLINE_QC']),
  remarks: z.string().optional().nullable()
});

export const QCStaffSwapSchema = z.object({
  allocationId: z.number().int().positive(),
  newWorkerId: z.number().int().positive(),
  reason: z.string().min(3, "Reason is required for swapping QC staff"),
  approvedBy: z.string().optional().nullable()
});

export const QCStaffTransferSchema = z.object({
  allocationId: z.number().int().positive(),
  unitName: z.string().optional().nullable(),
  floorId: z.number().int().positive().optional().nullable(),
  roomId: z.number().int().positive().optional().nullable(),
  machineArea: z.string().optional().nullable(),
  positions: z.array(z.string()).optional().default([]),
  reason: z.string().min(3, "Reason is required for transferring QC location"),
  approvedBy: z.string().optional().nullable()
});

export const QCTapEventSchema = z.object({
  nfcCardId: z.string().min(1, "NFC Card ID is required"),
  readerId: z.string().optional().nullable(),
  deviceId: z.string().optional().nullable(),
  idempotencyKey: z.string().optional().nullable(),
  locationHint: z.object({
    unitName: z.string().optional().nullable(),
    floorId: z.number().optional().nullable(),
    roomId: z.number().optional().nullable(),
    machineArea: z.string().optional().nullable(),
    position: z.string().optional().nullable()
  }).optional()
});

export const QCSubmitInspectionSchema = z.object({
  totalChecked: z.number().int().nonnegative(),
  verifiedQty: z.number().int().nonnegative(),
  defectiveQty: z.number().int().nonnegative(),
  reworkQty: z.number().int().nonnegative(),
  rejectedQty: z.number().int().nonnegative(),
  overallResult: z.enum(['PASS', 'FAIL', 'PARTIAL', 'REWORK', 'HOLD', 'REJECTED']),
  remarks: z.string().optional().nullable(),
  inspectionType: z.string().optional().nullable(),
  defects: z.array(z.object({
    categoryId: z.number().int().positive().optional().nullable(),
    categoryName: z.string(),
    severity: z.enum(['MINOR', 'MAJOR', 'CRITICAL']),
    defectQty: z.number().int().positive().default(1),
    garmentLocation: z.string().optional().nullable(),
    description: z.string().optional().nullable(),
    responsiblePersonId: z.number().int().positive().optional().nullable()
  })).optional().default([])
}).refine((data) => {
  return (data.verifiedQty + data.defectiveQty + data.reworkQty + data.rejectedQty) <= data.totalChecked;
}, {
  message: "Sum of verified, defective, rework, and rejected quantities cannot exceed total checked pieces"
});

export const QCSupervisorCloseSchema = z.object({
  reason: z.string().min(3, "Supervisor closing reason is mandatory"),
  supervisorName: z.string().min(2, "Supervisor name is required"),
  forcedResult: z.string().optional().nullable(),
  remarks: z.string().optional().nullable()
});

export const QCDefectUpdateSchema = z.object({
  status: z.enum(['OPEN', 'ASSIGNED', 'UNDER_CORRECTION', 'READY_FOR_REINSPECTION', 'REINSPECTED', 'RESOLVED', 'REJECTED', 'CLOSED']),
  correctiveAction: z.string().optional().nullable(),
  reworkNotes: z.string().optional().nullable(),
  reinspectionResult: z.string().optional().nullable(),
  responsiblePersonId: z.number().int().positive().optional().nullable()
});

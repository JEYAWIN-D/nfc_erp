import { z } from "zod";

export type QCResult = "Pass" | "Fail" | "Rework" | "Pending" | "Partial" | "Hold" | "Rejected";

export interface QCStaffAllocation {
  id: number;
  productionOrderId: number;
  productionOrder?: {
    id: number;
    orderNumber: string;
    buyerName: string;
    styleName: string;
    styleNumber: string;
    plannedQuantity: number;
  };
  qcStaffId: number;
  qcStaff?: {
    id: number;
    firstName: string;
    lastName: string;
    employeeCode: string;
    nfcCardId: string;
    department?: { name: string };
  };
  shiftId?: number | null;
  shift?: { id: number; shiftName: string };
  startDate: string;
  endDate?: string | null;
  status: 'ACTIVE' | 'INACTIVE';
  unitName?: string | null;
  floorId?: number | null;
  floor?: { id: number; name: string };
  roomId?: number | null;
  room?: { id: number; name: string };
  machineArea?: string | null;
  positions?: string[];
  responsibilities?: string[];
  remarks?: string | null;
  createdAt: string;
  updatedAt: string;
  _count?: { sessions: number };
}

export interface QCStaffAllocationHistory {
  id: number;
  allocationId?: number | null;
  productionOrderId: number;
  previousWorkerId?: number | null;
  previousWorker?: { firstName: string; lastName: string; employeeCode: string };
  newWorkerId?: number | null;
  newWorker?: { firstName: string; lastName: string; employeeCode: string };
  previousLocation?: any;
  newLocation?: any;
  changeType: string;
  reason: string;
  approvedBy?: string | null;
  createdAt: string;
}

export interface QCInspectionSession {
  id: string;
  sessionNumber: string;
  qcStaffId: number;
  qcStaff?: {
    id: number;
    firstName: string;
    lastName: string;
    employeeCode: string;
    nfcCardId: string;
  };
  nfcCardId: string;
  cardId?: string;
  readerId?: string | null;
  allocationId?: number | null;
  productionOrderId?: number | null;
  productionOrder?: {
    id: number;
    orderNumber: string;
    buyerName: string;
    styleName: string;
  };
  bundleId?: number | null;
  bundle?: {
    id: number;
    bundleNumber: string;
    quantity: number;
    completedQuantity: number;
  };
  machineId?: number | null;
  machine?: {
    id: number;
    machineCode: string;
    machineName: string;
    machineType?: string;
  };
  productionWorkerId?: number | null;
  productionWorker?: {
    id: number;
    firstName: string;
    lastName: string;
    employeeCode: string;
  };
  operationId?: number | null;
  operation?: {
    id: number;
    operationName: string;
    smv?: number;
  };
  unitName?: string | null;
  floorId?: number | null;
  floor?: { id: number; name: string };
  roomId?: number | null;
  machineArea?: string | null;
  position?: string | null;
  inspectionType?: string | null;
  firstTapTime: string;
  secondTapTime?: string | null;
  durationMinutes?: number | null;
  status: 'ACTIVE' | 'COMPLETED' | 'SUPERVISOR_CLOSED' | 'CANCELLED';
  totalChecked: number;
  verifiedQty: number;
  defectiveQty: number;
  reworkQty: number;
  rejectedQty: number;
  overallResult?: string | null;
  remarks?: string | null;
  closedBySupervisor: boolean;
  closureReason?: string | null;
  defects?: QCDefectRecord[];
  createdAt: string;
  updatedAt: string;
}

export interface QCDefectCategory {
  id: number;
  code: string;
  name: string;
  description?: string | null;
  severityDefault: 'MINOR' | 'MAJOR' | 'CRITICAL';
  status: 'ACTIVE' | 'INACTIVE';
}

export interface QCDefectRecord {
  id: number;
  defectCode: string;
  sessionId?: string | null;
  session?: QCInspectionSession;
  productionOrderId: number;
  productionOrder?: { orderNumber: string; buyerName: string; styleName: string };
  bundleId: number;
  bundle?: { bundleNumber: string; quantity: number };
  machineId?: number | null;
  machine?: { machineCode: string };
  productionWorkerId?: number | null;
  productionWorker?: { firstName: string; lastName: string; employeeCode: string };
  qcInspectorId: number;
  qcInspector?: { firstName: string; lastName: string; employeeCode: string };
  operationId?: number | null;
  operation?: { operationName: string };
  categoryId?: number | null;
  category?: QCDefectCategory;
  categoryName: string;
  defectName?: string;
  severity: 'MINOR' | 'MAJOR' | 'CRITICAL';
  defectQty: number;
  garmentLocation?: string | null;
  locationOnGarment?: string | null;
  description?: string | null;
  remarks?: string | null;
  status: 'OPEN' | 'ASSIGNED' | 'UNDER_CORRECTION' | 'READY_FOR_REINSPECTION' | 'REINSPECTED' | 'RESOLVED' | 'REJECTED' | 'CLOSED';
  responsiblePersonId?: number | null;
  responsiblePerson?: { firstName: string; lastName: string; employeeCode: string };
  assignedToWorkerId?: number | null;
  assignedToWorker?: { firstName: string; lastName: string; employeeCode: string };
  correctiveAction?: string | null;
  reworkNotes?: string | null;
  reworkVerifiedQty?: number | null;
  reinspectionResult?: string | null;
  closureDate?: string | null;
  evidencePhoto?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface QCInspectionRule {
  id: number;
  ruleName: string;
  ruleType: string;
  thresholdValue: number;
  operationId?: number | null;
  productionOrderId?: number | null;
  isActive: boolean;
}

export interface QCDashboardData {
  kpis: {
    activeProjects: number;
    totalQCInspectors: number;
    currentlyActiveInspectors: number;
    availableQCInspectors: number;
    totalInspections: number;
    totalBundlesInspected: number;
    totalPiecesChecked: number;
    totalVerifiedPieces: number;
    totalDefectivePieces: number;
    totalReworkPieces: number;
    totalRejectedPieces: number;
    openDefects: number;
    resolvedDefects: number;
    qcPassPercentage: number;
    qcFailurePercentage: number;
    passPercentage?: number;
    failurePercentage?: number;
    avgInspectionDurationSeconds?: number;
  };
  activeSessions: QCInspectionSession[];
  recentDefects: QCDefectRecord[];
  recentSessions: QCInspectionSession[];
  defectCategories?: any[];
}

export interface QCProjectReportData {
  project: {
    orderNumber: string;
    buyerName: string;
    styleName: string;
    styleNumber: string;
    plannedQuantity: number;
    plannedStartDate: string;
    plannedEndDate: string;
  };
  summary: {
    totalInspections: number;
    totalBundlesInspected: number;
    totalPiecesChecked: number;
    verifiedPieces: number;
    defectivePieces: number;
    reworkPieces: number;
    rejectedPieces: number;
    passRate: number;
    failureRate: number;
  };
  staffPerformance: Array<{
    qcStaffName: string;
    staffCode: string;
    inspections: number;
    piecesChecked: number;
    defectsFound: number;
    durationMinutes: number;
  }>;
  locationAnalysis: Array<{
    unitName: string;
    position: string;
    inspections: number;
    defects: number;
    passes: number;
    passPercentage: number;
  }>;
  defects: QCDefectRecord[];
  sessions: QCInspectionSession[];
}

export interface QCFactoryReportData {
  summary: {
    totalInspections: number;
    totalPiecesChecked: number;
    verifiedPieces: number;
    defectivePieces: number;
    reworkPieces: number;
    rejectedPieces: number;
    overallPassRate: number;
  };
  defectPareto: Array<{ name: string; count: number }>;
  activeAllocationsCount: number;
  sessions: QCInspectionSession[];
  defects: QCDefectRecord[];
}

export interface QCStaffAllocationReportItem {
  id: number;
  productionOrderId: number;
  orderNumber?: string;
  buyerName?: string;
  styleName?: string;
  qcStaffName: string;
  employeeCode?: string;
  nfcCardId?: string;
  unitName: string;
  floorName: string;
  roomName: string;
  machineArea: string;
  positions?: string[];
  responsibilities?: string[];
  status: string;
  shiftName: string;
  startDate: string;
  endDate?: string | null;
  totalInspections: number;
  totalDefectsIdentified: number;
  totalHoursLogged: number;
}

export interface QCTapResponse {
  action: 'FIRST_TAP_START' | 'SECOND_TAP_END' | 'DUPLICATE_TAP_IGNORED';
  session: QCInspectionSession;
  inspector: {
    id: number;
    name: string;
    employeeCode: string;
    nfcCardId?: string;
    department?: string;
  };
  productionDetails?: {
    orderNumber: string;
    buyerName: string;
    styleName: string;
    styleNumber: string;
    plannedQuantity: number;
  };
  locationDetails?: {
    unitName: string;
    floorId?: number | null;
    roomId?: number | null;
    machineArea: string;
    position: string;
  };
  machineDetails?: {
    id: number;
    machineCode: string;
    machineName: string;
    machineType?: string;
  } | null;
  productionWorkerDetails?: {
    id: number;
    name: string;
    employeeCode: string;
  } | null;
  bundleDetails?: {
    id: number;
    bundleNumber: string;
    quantity: number;
    completedQuantity: number;
    status: string;
    operationName?: string;
  } | null;
  message: string;
}

// Legacy Form compatibility
export interface QCInspection {
  id: string;
  inspectionId: string;
  bundleNumber: string;
  productionOrder: string;
  worker: string;
  machine: string;
  department: string;
  operation: string;
  inspector: string;
  result: QCResult;
  defectCount: number;
  remarks?: string;
  images: string[];
  date: string;
  timeline: {
    id: string;
    timestamp: string;
    action: string;
    actor: string;
  }[];
}

export const qcSchema = z.object({
  bundleNumber: z.string().min(1, "Bundle Number is required"),
  operation: z.string().min(1, "Operation is required"),
  inspector: z.string().min(1, "Inspector name is required"),
  result: z.enum(["Pass", "Fail", "Rework", "Pending"]),
  defectCount: z.number().min(0, "Defect count cannot be negative"),
  remarks: z.string().optional(),
});

export type QCFormValues = z.infer<typeof qcSchema>;
export type CreateQCRequest = Partial<QCInspection> & Record<string, any>;
export type UpdateQCRequest = Partial<QCInspection> & Record<string, any>;
export interface QCQueryParams {
  search?: string;
  status?: string;
  bundleId?: number;
  page?: number;
  limit?: number;
}

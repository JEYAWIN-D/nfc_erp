import { z } from "zod";

export const shiftSchema = z.object({
  id: z.union([z.string(), z.number()]).optional(),
  shiftCode: z.string().min(1, "Shift Code is required"),
  shiftName: z.string().min(1, "Shift Name is required"),
  startTime: z.string().min(4, "Start time is required"),
  endTime: z.string().min(4, "End time is required"),
  breakStart: z.string().optional().nullable(),
  breakEnd: z.string().optional().nullable(),
  lunchStart: z.string().optional().nullable(),
  lunchEnd: z.string().optional().nullable(),
  gracePeriodMinutes: z.number().int().min(0).default(15),
  workingHours: z.number().default(8),
  actualWorkingHours: z.number().optional().nullable(),
  overtimeEnabled: z.boolean().default(false),
  overtimeThresholdMinutes: z.number().int().min(0).default(0),
  factoryName: z.string().default("Main Factory"),
  unitName: z.string().default("Unit 1"),
  hallName: z.string().optional().nullable(),
  floorId: z.number().optional().nullable(),
  weeklyHolidays: z.array(z.string()).optional().nullable(),
  workingDays: z.array(z.string()).optional().nullable(),
  shiftSupervisor: z.string().optional().nullable(),
  isOvernight: z.boolean().default(false),
  status: z.enum(["ACTIVE", "INACTIVE", "ARCHIVED"]).default("ACTIVE"),
  _count: z.object({
    assignments: z.number().optional(),
    attendances: z.number().optional(),
    productionTasks: z.number().optional(),
    shiftSchedules: z.number().optional(),
    shiftDowntimes: z.number().optional(),
    shiftAlerts: z.number().optional(),
    qcStaffAllocations: z.number().optional(),
  }).optional(),
  assignments: z.array(z.any()).optional(),
});

export type Shift = z.infer<typeof shiftSchema>;

export interface ShiftSchedule {
  id: number;
  scheduleCode: string;
  productionOrderId: number;
  shiftId: number;
  scheduleDate: string;
  endDate?: string | null;
  recurrence: "ONCE" | "DAILY" | "WEEKLY" | "ALTERNATING";
  factoryName: string;
  unitName: string;
  floorId?: number | null;
  hallName?: string | null;
  productionRow?: string | null;
  targetQuantity: number;
  completedQuantity: number;
  status: "SCHEDULED" | "RUNNING" | "COMPLETED" | "CANCELLED" | "TRANSFERRED";
  assignedSupervisor?: string | null;
  remarks?: string | null;
  createdAt?: string;
  productionOrder?: {
    id: number;
    orderNumber: string;
    buyerName: string;
    styleName: string;
    styleNumber: string;
    plannedQuantity: number;
    completedQuantity: number;
    status: string;
  };
  shift?: Shift;
  floor?: {
    id: number;
    name: string;
    floorNumber: number;
  };
}

export interface ShiftDowntime {
  id: number;
  machineId: number;
  shiftId: number;
  productionOrderId?: number | null;
  downtimeType: "BREAKDOWN" | "MAINTENANCE" | "IDLE" | "SHIFT_CHANGE" | "POWER_FAILURE" | "MATERIAL_SHORTAGE" | "OTHER";
  reason: string;
  startTime: string;
  endTime?: string | null;
  durationMinutes?: number | null;
  reportedBy: string;
  correctiveAction?: string | null;
  status: "ACTIVE" | "RESOLVED";
  createdAt?: string;
  machine?: {
    id: number;
    machineCode: string;
    machineName: string;
  };
  shift?: {
    id: number;
    shiftName: string;
    shiftCode: string;
  };
}

export interface ShiftAlert {
  id: number;
  shiftId?: number | null;
  productionOrderId?: number | null;
  machineId?: number | null;
  workerId?: number | null;
  alertType:
    | "TARGET_MISSED"
    | "WORKER_ABSENT"
    | "MACHINE_BREAKDOWN"
    | "DELAYED_START"
    | "BUNDLE_PENDING"
    | "QC_THRESHOLD_EXCEEDED"
    | "MATERIAL_SHORTAGE"
    | "HANDOVER_MISSING"
    | "SCHEDULE_CONFLICT"
    | "STOPPAGE";
  severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  title: string;
  message: string;
  responsiblePerson?: string | null;
  status: "OPEN" | "ACKNOWLEDGED" | "RESOLVED" | "DISMISSED";
  resolutionNotes?: string | null;
  resolvedAt?: string | null;
  resolvedBy?: string | null;
  createdAt: string;
  shift?: { id: number; shiftName: string };
  productionOrder?: { id: number; orderNumber: string };
  machine?: { id: number; machineCode: string };
  worker?: { id: number; employeeCode: string; firstName: string; lastName: string };
}

export interface ShiftHandover {
  id: number;
  handoverCode: string;
  shiftId: number;
  fromShiftId?: number | null;
  toShiftId?: number | null;
  productionOrderId?: number | null;
  handoverDate: string;
  completedUnits: number;
  completedBundles: number;
  pendingBundles: number;
  qcVerifiedBundles: number;
  defectiveBundles: number;
  activeMachines: number;
  totalStaffPresent: number;
  outgoingSupervisor: string;
  incomingSupervisor?: string | null;
  handoverNotes?: string | null;
  machineStatusNotes?: string | null;
  pendingBundlesData?: any;
  breakdownNotes?: string | null;
  absenteeismNotes?: string | null;
  qcIssuesNotes?: string | null;
  materialShortages?: string | null;
  delaysNotes?: string | null;
  workTransferred?: string | null;
  nextShiftTargets?: string | null;
  status: "PENDING" | "ACKNOWLEDGED" | "COMPLETED";
  acknowledgedAt?: string | null;
  acknowledgedBy?: string | null;
  createdAt: string;
  shift?: Shift;
  productionOrder?: {
    id: number;
    orderNumber: string;
    styleName: string;
  };
}

export interface ShiftMonitoringDashboard {
  kpis: {
    activeFactories: number;
    activeOrders: number;
    activeShifts: number;
    employeesWorking: number;
    machinesRunning: number;
    machinesIdle: number;
    machinesBreakdown: number;
    totalMachines: number;
    productionToday: number;
    targetProduction: number;
    pendingProduction: number;
    qcDefects: number;
    currentDowntimeMinutes: number;
    efficiencyPct: number;
  };
  shiftComparison: Array<{
    shiftId: number;
    shiftName: string;
    shiftCode: string;
    startTime: string;
    endTime: string;
    isOvernight?: boolean;
    output: number;
    target: number;
    efficiency: number;
    workersPresent: number;
    machinesActive: number;
    downtimeMinutes: number;
    defectCount: number;
  }>;
  activeOrders: Array<{
    id: number;
    orderNumber: string;
    buyerName: string;
    styleName: string;
    styleNumber: string;
    plannedQuantity: number;
    completedQuantity: number;
    pendingQuantity: number;
    status: string;
  }>;
  recentAlerts: ShiftAlert[];
  recentDowntimes: ShiftDowntime[];
}

export interface ShiftHierarchyFloor {
  factoryName: string;
  unitName: string;
  floorId: number;
  floorName: string;
  floorNumber: number;
  halls: Array<{
    roomId: number;
    hallName: string;
    rows: Array<{
      rowName: string;
      totalMachines: number;
      runningMachines: number;
      breakdownMachines: number;
      machines: Array<{
        id: number;
        machineCode: string;
        machineName: string;
        machineType: string;
        status: "RUNNING" | "IDLE" | "BREAKDOWN" | "MAINTENANCE";
        positionIndex?: number;
        operator?: {
          id: number;
          employeeCode: string;
          name: string;
          department?: string;
        } | null;
        operation?: {
          id: number;
          code: string;
          name: string;
        } | null;
        currentOrder?: {
          id: number;
          orderNumber: string;
          buyerName: string;
          styleName: string;
        } | null;
        activeBundle?: {
          id: number;
          bundleNumber: string;
          quantity: number;
          completedQuantity: number;
        } | null;
      }>;
    }>;
  }>;
}

export interface ShiftStaffMember {
  id: number;
  employeeCode: string;
  name: string;
  department?: string;
  grade?: string;
  shift: string;
  shiftId?: number | null;
  machineNumber: string;
  machineId?: number | null;
  productionRow: string;
  operation: string;
  attendanceStatus: "PRESENT" | "ABSENT" | "ALLOCATED_NOT_LOGGED";
  loginTime?: string | null;
  logoutTime?: string | null;
  hoursWorked: number;
  overtimeHours: number;
  completedQuantity: number;
}

export interface ShiftBundleItem {
  id: number;
  bundleNumber: string;
  orderNumber?: string;
  styleName?: string;
  styleNumber?: string;
  buyerName?: string;
  quantity: number;
  completedQuantity: number;
  pendingQuantity: number;
  status: string;
  currentOperation: string;
  machineNumber: string;
  operatorName: string;
  qcStatus: string;
  continuityNote: string;
}

export interface ShiftQCData {
  summary: {
    activeInspectors: number;
    totalSessions: number;
    totalInspected: number;
    totalVerified: number;
    totalDefective: number;
    totalRework: number;
    totalRejected: number;
    defectRatePct: number;
  };
  inspectors: Array<{
    id: number;
    staffId: string;
    name: string;
    designation: string;
    shift: string;
    location: string;
    orderNumber?: string;
  }>;
  recentSessions: any[];
  defectBreakdown: Array<{
    id: number;
    defectCode: string;
    category: string;
    severity: string;
    orderNumber?: string;
    detectedAt: string;
    status: string;
  }>;
}

export interface ShiftSummaryReportData {
  company: {
    name: string;
    address: string;
    logo?: string;
  };
  reportMeta: {
    title: string;
    reportingDate: string;
    generatedAt: string;
    shiftCode: string;
    shiftName: string;
    timing: string;
    supervisor: string;
    factory: string;
    unit: string;
  };
  productionSummary: {
    totalOrdersRunning: number;
    targetQuantity: number;
    actualProduction: number;
    pendingProduction: number;
    efficiencyRate: string;
    totalBundlesProcessed: number;
    incompleteBundlesPending: number;
  };
  employeeSummary: {
    totalAllocated: number;
    presentCount: number;
    absentCount: number;
    overtimeCount: number;
    topPerformers: any[];
  };
  machineSummary: {
    totalMachines: number;
    runningMachines: number;
    idleMachines: number;
    breakdownMachines: number;
    utilizationRate: string;
    totalDowntimeMinutes: number;
  };
  qcSummary: any;
  activeOrders: any[];
  handovers: ShiftHandover[];
}

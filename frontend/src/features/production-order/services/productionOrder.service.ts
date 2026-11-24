import apiClient from '@/services/axios';
import type { ProductionOrder, ProductionOrderFormValues, OrderStatus } from '../types/production-order.types';

export interface ProductionOrderAPIResponse {
  id: number;
  orderNumber: string;
  buyerName: string;
  styleNumber: string;
  styleName: string;
  color: string;
  size: string;
  plannedQuantity: number;
  completedQuantity: number;
  priority: number;
  plannedStartDate: string;
  plannedEndDate: string;
  status: string;
  remarks: string | null;
  createdAt: string;
  updatedAt: string;
  productionTasks?: { 
    workerId: number | null, 
    machineId: number | null,
    worker?: { firstName: string, lastName: string, employeeCode: string },
    machine?: { machineName: string, machineCode: string }
  }[];
  _count?: {
    bundles: number;
  };
}

export interface OrderTraceabilityFilters {
  startDate?: string;
  endDate?: string;
  shiftId?: number;
  workerId?: number;
  bundleId?: number;
  qcStaffId?: number;
  machineId?: number;
  factoryName?: string;
  page?: number;
  limit?: number;
}

export interface ShiftHistoricalRecord {
  id: string; // date_shiftId
  date: string; // YYYY-MM-DD
  formattedDate: string; // e.g. "23 Nov 2026"
  shiftId: number;
  shiftCode: string;
  shiftName: string;
  startTime: string;
  endTime: string;
  workingHours: number;
  isOvernight: boolean;
  factoryName: string;
  unitName: string;
  hallName: string;
  floorName: string;

  // Section 3A Metrics
  totalStaffPresent: number;
  totalProductionStaff: number;
  totalQCStaff: number;
  totalBundlesHandled: number;
  totalPiecesProduced: number;
  totalQCInspected: number;
  totalDefects: number;
  totalRework: number;
  totalRejected: number;
  shiftWorkingHours: number;
  productionDurationHours: number;
  qcDurationHours: number;
  pendingActivities: number;

  // Section 3B: Staff working during that shift
  staff: Array<{
    workerId: number;
    employeeCode: string;
    name: string;
    designation: string;
    department: string;
    nfcCardId: string;
    attendanceIn: string | null;
    attendanceOut: string | null;
    shiftName: string;
    factoryName: string;
    unitName: string;
    hallName: string;
    floorName: string;
    machineCode: string;
    firstProductionActivity: string | null;
    lastProductionActivity: string | null;
    workingDurationMinutes: number;
    productiveDurationMinutes: number;
    bundlesHandled: number;
    piecesProcessed: number;
    qcObservations: number;
    defectQty: number;
    reworkQty: number;
    currentStatus: string;
    // Section 3C: Staff-Wise Bundle History
    bundles: Array<{
      bundleId: number;
      bundleNumber: string;
      operationName: string;
      openedAt: string;
      closedAt: string | null;
      durationMinutes: number;
      quantity: number;
      status: string;
      qcStatus: string;
    }>;
  }>;

  // QC Staff working during that shift
  qcStaff: Array<{
    qcStaffId: number;
    staffCode: string;
    name: string;
    nfcCardId: string;
    inspectionsCount: number;
    verifiedQty: number;
    defectiveQty: number;
    reworkQty: number;
    rejectedQty: number;
    durationMinutes: number;
    bundles: Array<{
      sessionId?: string;
      sessionNumber?: string;
      bundleId: number;
      bundleNumber: string;
      orderNumber: string;
      style: string;
      operationName: string;
      totalPieces: number;
      openedAt: string;
      closedAt: string | null;
      qcFirstTapTime?: string;
      qcSecondTapTime?: string | null;
      durationMinutes: number;
      verifiedQty: number;
      defectiveQty: number;
      damageQty: number;
      reworkQty: number;
      rejectedQty: number;
      newPrepareQty: number;
      status: string;
      overallResult: string;
      remarks?: string;
      requirements?: string;
      operatorName?: string;
      machineCode?: string;
    }>;
    sessions: Array<{
      sessionId: string;
      sessionNumber: string;
      bundleId: number;
      bundleNumber: string;
      firstTapTime: string;
      secondTapTime: string | null;
      durationMinutes: number;
      verifiedQty: number;
      defectiveQty: number;
      reworkQty: number;
      rejectedQty: number;
      status: string;
      overallResult: string;
      defects: Array<{
        code: string;
        category: string;
        severity: string;
        quantity: number;
        location: string;
        notes: string;
      }>;
    }>;
  }>;
}

export interface OrderTraceabilityData {
  order: {
    id: number;
    orderNumber: string;
    buyerName: string;
    customerName: string;
    styleNumber: string;
    styleName: string;
    color: string;
    size: string;
    plannedQuantity: number;
    completedQuantity: number;
    priority: number;
    plannedStartDate: string;
    plannedEndDate: string;
    status: string;
    remarks?: string;
    createdAt: string;
    updatedAt: string;
    roomName?: string;
    fabricName?: string;
  };
  filtersApplied?: OrderTraceabilityFilters;
  availableDates: string[];
  availableShifts: Array<{ id: number; shiftCode: string; shiftName: string }>;
  kpis: {
    totalPlannedQty: number;
    completedQty: number;
    pendingQty: number;
    completionPercentage: number;
    totalProductionDays: number;
    totalShiftsCount: number;
    totalBundles: number;
    completedBundles: number;
    inProgressBundles: number;
    pendingBundles: number;
    totalStaffInvolved: number;
    totalProductionHours: number;
    totalQCHours: number;
    totalAttendanceHours: number;
    verifiedQty: number;
    defectiveQty: number;
    reworkQty: number;
    rejectedQty: number;
    pendingInspectionQty: number;
    qcCompletionPercentage: number;
    qcPassRate: number;
    overallProductivity: number;
    delayMinutes: number;
    isOnTime: boolean;
  };
  dateShifts: ShiftHistoricalRecord[];
  timeline: Array<{
    id: string;
    timestamp: string;
    eventType: string;
    category: 'ORDER' | 'ATTENDANCE' | 'BUNDLE' | 'QC' | 'REWORK' | 'MACHINE' | 'AUDIT';
    title: string;
    description: string;
    staffName?: string;
    staffId?: number | string;
    nfcCardId?: string;
    bundleNumber?: string;
    bundleId?: number;
    machineCode?: string;
    machineName?: string;
    terminalCode?: string;
    shiftCode?: string;
    previousStatus?: string;
    newStatus?: string;
    durationMinutes?: number;
    details?: any;
  }>;
  bundles: Array<{
    id: number;
    bundleNumber: string;
    quantity: number;
    completedQuantity: number;
    status: string;
    qcStatus: string;
    tagCode: string;
    nfcUid: string;
    operationName: string;
    workerName: string;
    workerCode?: string;
    machineCode: string;
    openedAt?: string;
    closedAt?: string;
    workingMinutes: number;
    stageLogsCount: number;
    qcSessionsCount: number;
  }>;
  staff: Array<{
    staffId: number;
    employeeCode: string;
    name: string;
    designation: string;
    department: string;
    nfcCardId: string;
    bundlesHandled: number;
    piecesProduced: number;
    hoursWorked: number;
    efficiency: number;
    attendanceStatus: string;
  }>;
  machines: Array<{
    id: number;
    machineCode: string;
    machineName: string;
    terminalCode: string;
    nxmTerminalId: string;
    room: string;
    status: string;
    bundlesProcessed: number;
    piecesProduced: number;
  }>;
  shifts: Array<{
    shiftCode: string;
    shiftName: string;
    startTime: string;
    endTime: string;
    status: string;
    workersAssigned: number;
    bundlesProduced: number;
  }>;
  qc: {
    sessions: Array<{
      id: string;
      sessionNumber: string;
      qcStaffName: string;
      qcStaffCode?: string;
      nfcCardId?: string;
      readerId?: string;
      bundleNumber?: string;
      firstTapTime: string;
      secondTapTime?: string;
      durationMinutes: number;
      status: string;
      verifiedQty: number;
      defectiveQty: number;
      reworkQty: number;
      rejectedQty: number;
      overallResult: string;
      remarks?: string;
    }>;
    defects: Array<any>;
    reworks: Array<any>;
    categoryDistribution: Array<{ category: string; count: number; qty: number }>;
  };
  analytics: {
    plannedVsActual: { planned: number; completed: number; remaining: number };
    dailyProductionTrend: Array<{ date: string; produced: number; target: number }>;
    staffProductivity: Array<{ name: string; pieces: number; hours: number; efficiency: number }>;
    bundleStatusBreakdown: Array<{ status: string; count: number; percentage: number }>;
    qcQuantities: { verified: number; defective: number; rework: number; rejected: number; pending: number };
    defectCategories: Array<{ category: string; count: number }>;
    productionVsQcHours: { productionHours: number; qcHours: number };
    shiftComparison?: Array<{ shiftName: string; produced: number; qcVerified: number; defects: number }>;
    shiftStaffParticipation?: Array<{ shiftName: string; staffCount: number }>;
  };
  auditTrail: Array<any>;
}

const mapPriority = (p: number): 'low' | 'medium' | 'high' | 'urgent' => {
  if (p === 0) return 'low';
  if (p === 1) return 'medium';
  if (p === 2) return 'high';
  return 'urgent';
};

const mapPriorityToNumber = (p: string): number => {
  if (p === 'low') return 0;
  if (p === 'medium') return 1;
  if (p === 'high') return 2;
  if (p === 'urgent') return 3;
  return 0;
};

export const mapProductionOrderAPIToUI = (order: ProductionOrderAPIResponse): ProductionOrder => {
  let workersCount = 0;
  let machinesCount = 0;

  let workersList: { id: number, name: string, code: string }[] = [];
  let machinesList: { id: number, name: string, code: string }[] = [];

  if (order.productionTasks) {
    const uniqueWorkers = new Map();
    const uniqueMachines = new Map();

    order.productionTasks.forEach(t => {
      if (t.workerId && t.worker && !uniqueWorkers.has(t.workerId)) {
        uniqueWorkers.set(t.workerId, {
          id: t.workerId,
          name: `${t.worker.firstName} ${t.worker.lastName}`,
          code: t.worker.employeeCode
        });
      }
      if (t.machineId && t.machine && !uniqueMachines.has(t.machineId)) {
        uniqueMachines.set(t.machineId, {
          id: t.machineId,
          name: t.machine.machineName,
          code: t.machine.machineCode
        });
      }
    });

    workersCount = uniqueWorkers.size;
    machinesCount = uniqueMachines.size;
    workersList = Array.from(uniqueWorkers.values());
    machinesList = Array.from(uniqueMachines.values());
  }

  return {
    id: String(order.id),
    orderNumber: order.orderNumber,
    customerName: order.buyerName,
    styleNumber: order.styleNumber,
    color: order.color,
    size: order.size,
    targetQuantity: order.plannedQuantity,
    completedQuantity: order.completedQuantity,
    defectiveQuantity: 0,
    department: order.styleName || "Sewing",
    priority: mapPriority(order.priority),
    status: order.status.toLowerCase() as OrderStatus,
    startDate: order.plannedStartDate,
    dueDate: order.plannedEndDate,
    remarks: order.remarks || undefined,
    timeline: [],
    allocations: {
      workersCount,
      machinesCount,
      bundlesCount: order._count?.bundles || 0,
      workersList,
      machinesList
    }
  };
};

export const productionOrderService = {
  async getProductionOrders() {
    const { data } = await apiClient.get<{ success: boolean; data: ProductionOrderAPIResponse[] }>('/production-orders');
    return data.data.map(mapProductionOrderAPIToUI);
  },

  async getProductionOrder(id: string) {
    const { data } = await apiClient.get<{ success: boolean; data: ProductionOrderAPIResponse }>(`/production-orders/${id}`);
    return mapProductionOrderAPIToUI(data.data);
  },

  async getOrderTraceability(id: string | number, filters?: OrderTraceabilityFilters): Promise<OrderTraceabilityData> {
    const { data } = await apiClient.get<{ success: boolean; data: OrderTraceabilityData }>(`/production-orders/${id}/traceability`, {
      params: filters
    });
    return data.data;
  },

  async getBundleTraceability(orderId: string | number, bundleId: number) {
    const { data } = await apiClient.get<{ success: boolean; data: any }>(`/production-orders/${orderId}/traceability/bundle/${bundleId}`);
    return data.data;
  },

  async startQCSession(id: string | number, payload: { bundleId: number; qcStaffId?: number; nfcCardId?: string; readerId?: string }) {
    const { data } = await apiClient.post<{ success: boolean; data: any }>(`/production-orders/${id}/qc/session`, payload);
    return data.data;
  },

  async submitQCInspection(id: string | number, payload: {
    sessionId: string;
    bundleQuantity: number;
    verifiedQty: number;
    defectiveQty: number;
    reworkQty: number;
    rejectedQty?: number;
    pendingInspectionQty?: number;
    defectCategory?: string;
    defectDescription?: string;
    defectSeverity?: string;
    remarks?: string;
    isFinalComplete?: boolean;
  }) {
    const { data } = await apiClient.post<{ success: boolean; data: any }>(`/production-orders/${id}/qc/inspect`, payload);
    return data.data;
  },

  async closeQCSession(id: string | number, sessionId: string) {
    const { data } = await apiClient.post<{ success: boolean; data: any }>(`/production-orders/${id}/qc/close-session`, { sessionId });
    return data.data;
  },

  async applyCorrection(id: string | number, payload: {
    entityType: 'ORDER' | 'BUNDLE' | 'QC' | 'ATTENDANCE';
    entityId: number | string;
    fieldName: string;
    previousValue: any;
    updatedValue: any;
    reason: string;
    modifiedBy: string;
  }) {
    const { data } = await apiClient.patch<{ success: boolean; data: any }>(`/production-orders/${id}/correction`, payload);
    return data.data;
  },

  async createProductionOrder(payload: ProductionOrderFormValues) {
    const endDate = new Date(payload.dueDate);
    endDate.setHours(23, 59, 59, 999);

    const apiPayload = {
      orderNumber: `PO-${Date.now()}`,
      buyerName: payload.customerName,
      styleNumber: payload.styleNumber,
      styleName: payload.department,
      color: payload.color,
      size: payload.size,
      plannedQuantity: payload.targetQuantity,
      priority: mapPriorityToNumber(payload.priority),
      plannedStartDate: new Date().toISOString(),
      plannedEndDate: endDate.toISOString(),
      remarks: payload.remarks
    };
    const { data } = await apiClient.post<{ success: boolean; data: ProductionOrderAPIResponse }>('/production-orders', apiPayload);
    return mapProductionOrderAPIToUI(data.data);
  },

  async updateProductionOrder(id: string, payload: Partial<ProductionOrderFormValues>) {
    const apiPayload: any = {};
    if (payload.customerName) apiPayload.buyerName = payload.customerName;
    if (payload.styleNumber) apiPayload.styleNumber = payload.styleNumber;
    if (payload.department) apiPayload.styleName = payload.department;
    if (payload.color) apiPayload.color = payload.color;
    if (payload.size) apiPayload.size = payload.size;
    if (payload.targetQuantity) apiPayload.plannedQuantity = payload.targetQuantity;
    if (payload.priority) apiPayload.priority = mapPriorityToNumber(payload.priority);
    if (payload.dueDate) {
      const endDate = new Date(payload.dueDate);
      endDate.setHours(23, 59, 59, 999);
      apiPayload.plannedEndDate = endDate.toISOString();
    }
    if (payload.remarks !== undefined) apiPayload.remarks = payload.remarks;

    const { data } = await apiClient.put<{ success: boolean; data: ProductionOrderAPIResponse }>(`/production-orders/${id}`, apiPayload);
    return mapProductionOrderAPIToUI(data.data);
  },
  
  async updateStatus(id: string, status: string) {
    const { data } = await apiClient.patch<{ success: boolean; data: ProductionOrderAPIResponse }>(`/production-orders/${id}/status`, { status: status.toUpperCase() });
    return mapProductionOrderAPIToUI(data.data);
  },

  async deleteProductionOrder(id: string) {
    await apiClient.delete(`/production-orders/${id}`);
  }
};

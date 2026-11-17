import apiClient from '@/services/axios';
import type {
  QCStaffAllocation,
  QCStaffAllocationHistory,
  QCInspectionSession,
  QCDefectCategory,
  QCDefectRecord,
  QCInspectionRule,
  QCDashboardData,
  QCProjectReportData,
  QCFactoryReportData,
  QCStaffAllocationReportItem,
  QCTapResponse,
  QCInspection,
  QCQueryParams
} from '../types/qc.types';

const BASE = '/qc';

export const qcService = {
  // ─── Allocations ───
  async getAllocations(params?: any): Promise<QCStaffAllocation[]> {
    const { data } = await apiClient.get<{ success: boolean; data: QCStaffAllocation[] }>(`${BASE}/allocations`, { params });
    return data.data;
  },

  async getAllocationById(id: number): Promise<QCStaffAllocation> {
    const { data } = await apiClient.get<{ success: boolean; data: QCStaffAllocation }>(`${BASE}/allocations/${id}`);
    return data.data;
  },

  async allocateStaff(payload: any): Promise<QCStaffAllocation> {
    const { data } = await apiClient.post<{ success: boolean; data: QCStaffAllocation }>(`${BASE}/allocations`, payload);
    return data.data;
  },

  async updateAllocation(id: number, payload: any): Promise<QCStaffAllocation> {
    const { data } = await apiClient.put<{ success: boolean; data: QCStaffAllocation }>(`${BASE}/allocations/${id}`, payload);
    return data.data;
  },

  async swapStaff(payload: { allocationId: number; newWorkerId: number; reason: string; approvedBy?: string }): Promise<QCStaffAllocation> {
    const { data } = await apiClient.post<{ success: boolean; data: QCStaffAllocation }>(`${BASE}/allocations/swap`, payload);
    return data.data;
  },

  async transferLocation(payload: {
    allocationId: number;
    unitName?: string;
    floorId?: number;
    roomId?: number;
    machineArea?: string;
    positions?: string[];
    reason: string;
    approvedBy?: string;
  }): Promise<QCStaffAllocation> {
    const { data } = await apiClient.post<{ success: boolean; data: QCStaffAllocation }>(`${BASE}/allocations/transfer`, payload);
    return data.data;
  },

  async deleteAllocation(id: number, reason?: string): Promise<any> {
    const { data } = await apiClient.delete(`${BASE}/allocations/${id}`, { data: { reason } });
    return data.data;
  },

  async getAllocationHistory(productionOrderId: number): Promise<QCStaffAllocationHistory[]> {
    const { data } = await apiClient.get<{ success: boolean; data: QCStaffAllocationHistory[] }>(`${BASE}/allocations/history/${productionOrderId}`);
    return data.data;
  },

  // ─── RFID First Tap & Second Tap IoT ───
  async handleTap(payload: {
    nfcCardId: string;
    readerId?: string;
    deviceId?: string;
    idempotencyKey?: string;
    locationHint?: any;
  }): Promise<QCTapResponse> {
    const { data } = await apiClient.post<{ success: boolean; data: QCTapResponse }>(`${BASE}/tap`, payload);
    return data.data;
  },

  // ─── Sessions ───
  async getSessions(params?: any): Promise<QCInspectionSession[]> {
    const { data } = await apiClient.get<{ success: boolean; data: QCInspectionSession[] }>(`${BASE}/sessions`, { params });
    return data.data;
  },

  async getSessionById(id: string): Promise<QCInspectionSession> {
    const { data } = await apiClient.get<{ success: boolean; data: QCInspectionSession }>(`${BASE}/sessions/${id}`);
    return data.data;
  },

  async submitInspection(sessionId: string, payload: any): Promise<any> {
    const { data } = await apiClient.post(`${BASE}/sessions/${sessionId}/submit`, payload);
    return data.data;
  },

  async supervisorClose(sessionId: string, payload: { reason: string; supervisorName: string; forcedResult?: string; remarks?: string }): Promise<any> {
    const { data } = await apiClient.post(`${BASE}/sessions/${sessionId}/supervisor-close`, payload);
    return data.data;
  },

  // ─── Defects ───
  async getDefects(params?: any): Promise<QCDefectRecord[]> {
    const { data } = await apiClient.get<{ success: boolean; data: QCDefectRecord[] }>(`${BASE}/defects`, { params });
    return data.data;
  },

  async updateDefect(id: number, payload: any): Promise<QCDefectRecord> {
    const { data } = await apiClient.put<{ success: boolean; data: QCDefectRecord }>(`${BASE}/defects/${id}`, payload);
    return data.data;
  },

  async getDefectCategories(): Promise<QCDefectCategory[]> {
    const { data } = await apiClient.get<{ success: boolean; data: QCDefectCategory[] }>(`${BASE}/categories`);
    return data.data;
  },

  async createDefectCategory(payload: any): Promise<QCDefectCategory> {
    const { data } = await apiClient.post<{ success: boolean; data: QCDefectCategory }>(`${BASE}/categories`, payload);
    return data.data;
  },

  // ─── Dashboards & Reports ───
  async getQCDashboard(params?: any): Promise<QCDashboardData> {
    const { data } = await apiClient.get<{ success: boolean; data: QCDashboardData }>(`${BASE}/dashboard`, { params });
    return data.data;
  },

  async getProjectReport(productionOrderId: number): Promise<QCProjectReportData> {
    const { data } = await apiClient.get<{ success: boolean; data: QCProjectReportData }>(`${BASE}/reports/project/${productionOrderId}`);
    return data.data;
  },

  async getFactoryReport(params?: any): Promise<QCFactoryReportData> {
    const { data } = await apiClient.get<{ success: boolean; data: QCFactoryReportData }>(`${BASE}/reports/factory`, { params });
    return data.data;
  },

  async getStaffAllocationReport(params?: any): Promise<QCStaffAllocationReportItem[]> {
    const { data } = await apiClient.get<{ success: boolean; data: QCStaffAllocationReportItem[] }>(`${BASE}/reports/staff-allocation`, { params });
    return data.data;
  },

  async getInspectionRules(): Promise<QCInspectionRule[]> {
    const { data } = await apiClient.get<{ success: boolean; data: QCInspectionRule[] }>(`${BASE}/rules`);
    return data.data;
  },

  async saveInspectionRule(payload: any): Promise<QCInspectionRule> {
    const { data } = await apiClient.post<{ success: boolean; data: QCInspectionRule }>(`${BASE}/rules`, payload);
    return data.data;
  },

  // Legacy helpers for old components
  async getById(id: number | string): Promise<any> {
    return this.getSessionById(String(id));
  },

  async create(data: any): Promise<any> {
    return this.submitInspection(data.id || String(Date.now()), data);
  },

  async update(id: number | string, data: any): Promise<any> {
    return this.submitInspection(String(id), data);
  },

  async delete(id: number | string): Promise<any> {
    return true;
  },

  async getAll(params?: QCQueryParams): Promise<QCInspection[]> {
    try {
      const { data } = await apiClient.get<any>(`${BASE}/sessions`, { params });
      const items = Array.isArray(data.data) ? data.data : [];
      return items.map((s: any) => ({
        id: s.id,
        inspectionId: s.sessionNumber,
        bundleNumber: s.bundle?.bundleNumber || "Unassigned",
        productionOrder: s.productionOrder?.orderNumber || "PO-Default",
        worker: s.productionWorker ? `${s.productionWorker.firstName} ${s.productionWorker.lastName}` : "Unassigned",
        machine: s.machine?.machineCode || s.position || "Line Station",
        department: "Sewing",
        operation: s.operation?.operationName || s.inspectionType || "Inline QC",
        inspector: s.qcStaff ? `${s.qcStaff.firstName} ${s.qcStaff.lastName}` : "QC Inspector",
        result: (s.overallResult === 'PASS' ? 'Pass' : (s.overallResult === 'FAIL' ? 'Fail' : (s.overallResult === 'REWORK' ? 'Rework' : 'Pending'))) as any,
        defectCount: s.defectiveQty || 0,
        remarks: s.remarks || undefined,
        images: [],
        date: s.firstTapTime,
        timeline: []
      }));
    } catch {
      return [];
    }
  }
};

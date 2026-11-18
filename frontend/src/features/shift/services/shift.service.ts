import apiClient from "@/services/axios";
import type {
  Shift,
  ShiftSchedule,
  ShiftDowntime,
  ShiftAlert,
  ShiftHandover,
  ShiftMonitoringDashboard,
  ShiftHierarchyFloor,
  ShiftStaffMember,
  ShiftBundleItem,
  ShiftQCData,
  ShiftSummaryReportData,
} from "../types/shift.types";

const BASE = "/shifts";

export const shiftService = {
  // ==========================================
  // SHIFT MASTER
  // ==========================================

  async getAll(params?: any): Promise<Shift[]> {
    const { data } = await apiClient.get<{ success: boolean; data: Shift[] }>(BASE, { params });
    return data.data;
  },

  async getShifts(params?: any): Promise<Shift[]> {
    return this.getAll(params);
  },

  async getById(id: number | string): Promise<Shift> {
    const { data } = await apiClient.get<{ success: boolean; data: Shift }>(`${BASE}/${id}`);
    return data.data;
  },

  async getShift(id: number | string): Promise<Shift> {
    return this.getById(id);
  },

  async create(payload: Partial<Shift>): Promise<Shift> {
    const { data } = await apiClient.post<{ success: boolean; data: Shift }>(BASE, payload);
    return data.data;
  },

  async createShift(payload: Partial<Shift>): Promise<Shift> {
    return this.create(payload);
  },

  async update(id: number | string, payload: Partial<Shift>): Promise<Shift> {
    const { data } = await apiClient.put<{ success: boolean; data: Shift }>(`${BASE}/${id}`, payload);
    return data.data;
  },

  async updateShift(id: number | string, payload: Partial<Shift>): Promise<Shift> {
    return this.update(id, payload);
  },

  async delete(id: number | string): Promise<void> {
    await apiClient.delete(`${BASE}/${id}`);
  },

  async deleteShift(id: number | string): Promise<void> {
    return this.delete(id);
  },

  async changeStatus(id: number | string, status: string): Promise<Shift> {
    const { data } = await apiClient.patch<{ success: boolean; data: Shift }>(`${BASE}/${id}/status`, { status });
    return data.data;
  },

  // ==========================================
  // REAL-TIME MONITORING
  // ==========================================

  async getMonitoringDashboard(shiftId?: number, date?: string): Promise<ShiftMonitoringDashboard> {
    const { data } = await apiClient.get<{ success: boolean; data: ShiftMonitoringDashboard }>(
      `${BASE}/monitoring/dashboard`,
      { params: { shiftId, date } }
    );
    return data.data;
  },

  async getMonitoringHierarchy(shiftId?: number): Promise<ShiftHierarchyFloor[]> {
    const { data } = await apiClient.get<{ success: boolean; data: ShiftHierarchyFloor[] }>(
      `${BASE}/monitoring/hierarchy`,
      { params: { shiftId } }
    );
    return data.data;
  },

  async getMonitoringStaff(shiftId?: number, date?: string): Promise<ShiftStaffMember[]> {
    const { data } = await apiClient.get<{ success: boolean; data: ShiftStaffMember[] }>(
      `${BASE}/monitoring/staff`,
      { params: { shiftId, date } }
    );
    return data.data;
  },

  async reallocateStaff(payload: {
    workerId: number;
    targetShiftId: number;
    targetMachineId?: number | null;
    targetOperationId?: number | null;
    reason: string;
    authorizedBy?: string | null;
  }): Promise<any> {
    const { data } = await apiClient.post<{ success: boolean; data: any; message: string }>(
      `${BASE}/monitoring/staff/reallocate`,
      payload
    );
    return data;
  },

  async getMonitoringBundles(shiftId?: number, productionOrderId?: number): Promise<ShiftBundleItem[]> {
    const { data } = await apiClient.get<{ success: boolean; data: ShiftBundleItem[] }>(
      `${BASE}/monitoring/bundles`,
      { params: { shiftId, productionOrderId } }
    );
    return data.data;
  },

  async getMonitoringQC(shiftId?: number, date?: string): Promise<ShiftQCData> {
    const { data } = await apiClient.get<{ success: boolean; data: ShiftQCData }>(
      `${BASE}/monitoring/qc`,
      { params: { shiftId, date } }
    );
    return data.data;
  },

  // ==========================================
  // SHIFT HANDOVERS
  // ==========================================

  async getHandovers(params?: any): Promise<ShiftHandover[]> {
    const { data } = await apiClient.get<{ success: boolean; data: ShiftHandover[] }>(`${BASE}/handover`, {
      params,
    });
    return data.data;
  },

  async getHandoverById(id: number | string): Promise<ShiftHandover> {
    const { data } = await apiClient.get<{ success: boolean; data: ShiftHandover }>(`${BASE}/handover/${id}`);
    return data.data;
  },

  async createHandover(payload: any): Promise<ShiftHandover> {
    const { data } = await apiClient.post<{ success: boolean; data: ShiftHandover }>(`${BASE}/handover`, payload);
    return data.data;
  },

  async acknowledgeHandover(id: number, payload: { incomingSupervisor: string; notes?: string | null }): Promise<ShiftHandover> {
    const { data } = await apiClient.patch<{ success: boolean; data: ShiftHandover }>(
      `${BASE}/handover/${id}/acknowledge`,
      payload
    );
    return data.data;
  },

  // ==========================================
  // SHIFT SCHEDULES
  // ==========================================

  async getSchedules(params?: any): Promise<ShiftSchedule[]> {
    const { data } = await apiClient.get<{ success: boolean; data: ShiftSchedule[] }>(`${BASE}/schedules`, {
      params,
    });
    return data.data;
  },

  async createSchedule(payload: any): Promise<ShiftSchedule> {
    const { data } = await apiClient.post<{ success: boolean; data: ShiftSchedule }>(`${BASE}/schedules`, payload);
    return data.data;
  },

  async updateSchedule(id: number, payload: any): Promise<ShiftSchedule> {
    const { data } = await apiClient.put<{ success: boolean; data: ShiftSchedule }>(`${BASE}/schedules/${id}`, payload);
    return data.data;
  },

  async deleteSchedule(id: number): Promise<void> {
    await apiClient.delete(`${BASE}/schedules/${id}`);
  },

  // ==========================================
  // DOWNTIMES
  // ==========================================

  async getDowntimes(params?: any): Promise<ShiftDowntime[]> {
    const { data } = await apiClient.get<{ success: boolean; data: ShiftDowntime[] }>(`${BASE}/downtime`, {
      params,
    });
    return data.data;
  },

  async createDowntime(payload: any): Promise<ShiftDowntime> {
    const { data } = await apiClient.post<{ success: boolean; data: ShiftDowntime }>(`${BASE}/downtime`, payload);
    return data.data;
  },

  async resolveDowntime(id: number, payload: { endTime?: string; correctiveAction: string }): Promise<ShiftDowntime> {
    const { data } = await apiClient.patch<{ success: boolean; data: ShiftDowntime }>(
      `${BASE}/downtime/${id}/resolve`,
      payload
    );
    return data.data;
  },

  // ==========================================
  // ALERTS & EXCEPTIONS
  // ==========================================

  async getAlerts(params?: any): Promise<ShiftAlert[]> {
    const { data } = await apiClient.get<{ success: boolean; data: ShiftAlert[] }>(`${BASE}/alerts`, {
      params,
    });
    return data.data;
  },

  async createAlert(payload: any): Promise<ShiftAlert> {
    const { data } = await apiClient.post<{ success: boolean; data: ShiftAlert }>(`${BASE}/alerts`, payload);
    return data.data;
  },

  async resolveAlert(id: number, payload: { resolutionNotes: string; resolvedBy?: string | null }): Promise<ShiftAlert> {
    const { data } = await apiClient.patch<{ success: boolean; data: ShiftAlert }>(
      `${BASE}/alerts/${id}/resolve`,
      payload
    );
    return data.data;
  },

  // ==========================================
  // REPORT GENERATION
  // ==========================================

  async getShiftSummaryReport(shiftId: number, date?: string): Promise<ShiftSummaryReportData> {
    const { data } = await apiClient.get<{ success: boolean; data: ShiftSummaryReportData }>(
      `${BASE}/${shiftId}/report`,
      { params: { date } }
    );
    return data.data;
  },
};

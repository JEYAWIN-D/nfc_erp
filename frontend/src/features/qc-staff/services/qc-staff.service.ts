import apiClient from '@/services/axios';
import type { QCStaff, QCStaffStats, CreateQCStaffInput, UpdateQCStaffInput, QCStaffFilter } from '../types/qc-staff.types';

const BASE = '/qc-staff';

export const qcStaffService = {
  async getAll(params?: QCStaffFilter): Promise<QCStaff[]> {
    const { data } = await apiClient.get<{ success: boolean; data: QCStaff[] }>(BASE, { params });
    return data.data;
  },

  async getAvailable(shiftId?: number): Promise<QCStaff[]> {
    const { data } = await apiClient.get<{ success: boolean; data: QCStaff[] }>(`${BASE}/available`, {
      params: shiftId ? { shiftId } : undefined,
    });
    return data.data;
  },

  async getById(id: number): Promise<QCStaff> {
    const { data } = await apiClient.get<{ success: boolean; data: QCStaff }>(`${BASE}/${id}`);
    return data.data;
  },

  async create(payload: CreateQCStaffInput): Promise<QCStaff> {
    const { data } = await apiClient.post<{ success: boolean; data: QCStaff }>(BASE, payload);
    return data.data;
  },

  async update(id: number, payload: UpdateQCStaffInput): Promise<QCStaff> {
    const { data } = await apiClient.put<{ success: boolean; data: QCStaff }>(`${BASE}/${id}`, payload);
    return data.data;
  },

  async updatePresence(id: number, attendanceStatus: 'PRESENT' | 'ON_LEAVE' | 'ABSENT'): Promise<QCStaff> {
    const { data } = await apiClient.patch<{ success: boolean; data: QCStaff }>(`${BASE}/${id}/presence`, {
      attendanceStatus,
    });
    return data.data;
  },

  async delete(id: number): Promise<void> {
    await apiClient.delete(`${BASE}/${id}`);
  },

  async getStats(): Promise<QCStaffStats> {
    const { data } = await apiClient.get<{ success: boolean; data: QCStaffStats }>(`${BASE}/stats`);
    return data.data;
  },
};

import apiClient from '@/services/axios';
import type { AssignmentData, AssignmentStatus, AssignmentPriority } from '../types/assignment.types';

export interface AssignmentAPIResponse {
  id: number;
  workerId: number;
  machineId: number;
  operationId: number;
  shiftId: number;
  assignedBy: string | null;
  assignedAt: string;
  releasedAt: string | null;
  status: string;
  remarks: string | null;
  createdAt: string;
  updatedAt: string;
  worker?: any;
  machine?: any;
  operation?: any;
  shift?: any;
}

export const mapAssignmentAPIToUI = (data: AssignmentAPIResponse): AssignmentData => {
  return {
    id: String(data.id),
    assignmentId: `ASN-${data.id}`,
    department: (data as any).productionTask?.department?.name || data.machine?.department?.name || data.worker?.department?.name || 'Sewing',
    operation: data.operation?.operationName || (data as any).productionTask?.operation?.operationName || 'Unknown Operation',
    shift: data.shift?.shiftName || 'Morning Shift',
    status: data.status.toLowerCase() as AssignmentStatus,
    priority: ((data as any).productionTask?.priority === 1 ? 'high' : ((data as any).productionTask?.priority === 2 ? 'urgent' : 'medium')) as AssignmentPriority,
    worker: {
      id: String(data.workerId),
      name: data.worker ? `${data.worker.firstName} ${data.worker.lastName}` : 'Unknown Worker',
      employeeCode: data.worker?.employeeCode || 'UNK',
      grade: data.worker?.grade?.code || data.worker?.grade || 'Grade A',
      skill: data.worker?.skillLevel || 'Skilled'
    },
    machine: {
      id: String(data.machineId),
      machineId: data.machine?.machineCode || 'UNK',
      name: data.machine?.machineName || data.machine?.name || 'Sewing Machine',
      status: (data.machine?.status?.toLowerCase() || 'offline') as any
    },
    production: {
      orderId: (data as any).productionTask?.productionOrder?.orderNumber || 'General Production',
      bundleId: (data as any).productionTask?.bundle?.bundleNumber || ((data as any).productionTask?.bundleId ? `BND-${(data as any).productionTask.bundleId}` : 'Batch Order'),
      style: (data as any).productionTask?.productionOrder?.styleName || (data as any).productionTask?.productionOrder?.styleNumber || 'Standard Style',
      targetQuantity: (data as any).productionTask?.targetQuantity || 100,
      completedQuantity: (data as any).productionTask?.completedQuantity || 0
    },
    assignedTime: data.assignedAt,
    expectedCompletion: new Date(new Date(data.assignedAt).getTime() + 8 * 60 * 60 * 1000).toISOString(), // Mocked +8 hrs
    supervisor: data.assignedBy || 'System',
    remarks: data.remarks || undefined,
    timeline: [
      {
        id: `tl-${data.id}-1`,
        timestamp: data.assignedAt,
        title: 'Assignment Created',
        description: `Assigned to ${data.worker ? data.worker.firstName : 'Worker'}`,
        status: 'completed'
      }
    ]
  };
};

export const assignmentService = {
  async getAssignments(params?: any) {
    const { data } = await apiClient.get<{ success: boolean; data: { data: AssignmentAPIResponse[], total: number } }>('/assignments', { params });
    return {
      data: data.data.data.map(mapAssignmentAPIToUI),
      total: data.data.total
    };
  },

  async getAssignmentById(id: string) {
    if (!id || id === 'null' || id === 'undefined') return null;
    const { data } = await apiClient.get<{ success: boolean; data: AssignmentAPIResponse }>(`/assignments/${id}`);
    return mapAssignmentAPIToUI(data.data);
  },

  async createAssignment(payload: any) {
    const { data } = await apiClient.post<{ success: boolean; data: AssignmentAPIResponse }>('/assignments', payload);
    return mapAssignmentAPIToUI(data.data);
  },

  async updateAssignment(id: string, payload: any) {
    const { data } = await apiClient.put<{ success: boolean; data: AssignmentAPIResponse }>(`/assignments/${id}`, payload);
    return mapAssignmentAPIToUI(data.data);
  },

  async releaseAssignment(id: string) {
    const { data } = await apiClient.patch<{ success: boolean; data: AssignmentAPIResponse }>(`/assignments/${id}/release`);
    return mapAssignmentAPIToUI(data.data);
  }
};

import apiClient from '@/services/axios';
import type { MachineData, MachineFormData, MachineStatus, MachineHealth, MachineType } from '../types/machine.types';

// Interface for Backend Response
export interface MachineAPIResponse {
  id: number;
  machineCode: string;
  machineName: string;
  departmentId: number;
  machineTypeId: number;
  terminalId: number;
  roomId?: number;
  rowIndex?: number;
  positionIndex?: number;
  status: string;
  department?: {
    id: number;
    name: string;
  };
  machineType?: {
    id: number;
    name: string;
  };
  terminal?: {
    id: number;
    name: string;
    terminalCode: string;
  };
  assignments?: Array<{
    id: number;
    workerId: number;
    machineId: number;
    operationId?: number;
    shiftId?: number;
    assignedAt: string;
    status: string;
    worker?: {
      id: number;
      firstName: string;
      lastName: string;
      employeeCode: string;
    };
    operation?: {
      operationName: string;
    };
    shift?: {
      name: string;
    };
  }>;
  createdAt: string;
  updatedAt: string;
}

// Static Mappings for IDs
const DEPT_MAP: Record<string, number> = {
  'Stitching': 1,
  'Cutting': 2,
  'Finishing': 3,
  'Packing': 4,
};

const MACHINE_TYPE_MAP: Record<string, number> = {
  "Single Needle": 1,
  "Double Needle": 2,
  "Overlock": 3,
  "Flatlock": 4,
  "Interlock": 5,
  "Bar Tack": 6,
  "Button Hole": 7,
  "Feed Off Arm": 8,
  "Embroidery": 9,
  "Cutting": 10,
};

// Map backend API data to frontend UI format
export const mapMachineAPIToUI = (data: MachineAPIResponse, latestAttendance?: any): MachineData => {
  let attendanceState: 'present' | 'checked_out' | 'assigned_not_present' = 'assigned_not_present';
  let checkInTime: string | undefined = undefined;
  let checkOutTime: string | undefined = undefined;

  if (latestAttendance) {
    if (latestAttendance.attendanceType === 'IN') {
      attendanceState = 'present';
      checkInTime = latestAttendance.tapTime;
    } else if (latestAttendance.attendanceType === 'OUT') {
      attendanceState = 'checked_out';
      checkOutTime = latestAttendance.tapTime;
    }
  }

  const activeBundle = (data as any).bundles && (data as any).bundles.length > 0 ? (data as any).bundles[0] : null;
  const taskObj = (data as any).productionTasks && (data as any).productionTasks.length > 0 ? (data as any).productionTasks[0] : null;
  const assignmentObj = data.assignments && data.assignments.length > 0 ? data.assignments[0] : null;
  const activeWorker = assignmentObj?.worker || taskObj?.worker;

  const currentAssignment = (assignmentObj || taskObj) ? {
    workerId: activeWorker?.employeeCode || String(assignmentObj?.workerId || taskObj?.workerId || ''),
    workerName: activeWorker ? `${activeWorker.firstName} ${activeWorker.lastName}` : "Assigned Operator",
    operation: taskObj?.operation?.operationName || taskObj?.operation?.name || assignmentObj?.operation?.operationName || (assignmentObj?.operation as any)?.name || "Assigned Operation",
    project: taskObj?.productionOrder?.styleName || 'Production Order',
    productionOrder: taskObj?.productionOrder?.orderNumber || 'Active Order',
    department: taskObj?.department?.name || data.department?.name || 'General',
    assignedAt: assignmentObj?.assignedAt || taskObj?.createdAt || data.createdAt,
    shift: (assignmentObj?.shift as any)?.shiftName || assignmentObj?.shift?.name || "Morning",
    checkInTime,
    checkOutTime,
    attendanceState,
  } : undefined;

  const todayTarget = taskObj?.targetQuantity || (activeBundle ? activeBundle.quantity : 0);
  const todayCompleted = taskObj?.completedQuantity || (activeBundle ? activeBundle.completedQuantity : 0);
  const efficiency = todayTarget > 0 ? Math.round((todayCompleted / todayTarget) * 100) : 0;

  return {
    id: data.machineCode,
    rawId: data.id,
    dbId: data.id,
    machineId: data.machineCode,
    name: data.machineName,
    department: data.department?.name || 'Unknown',
    type: (data.machineType?.name || 'Single Needle') as MachineType,
    building: 'Main Facility',
    floor: String((data as any).room?.floor?.floorNumber || '1'),
    room: (data as any).room?.roomName || (data as any).room?.name || (data.roomId ? `Room ${data.roomId}` : 'Unassigned'),
    productionLine: data.rowIndex != null ? `Row ${data.rowIndex + 1}` : 'Line 1',
    status: attendanceState === 'present' ? 'running' : (attendanceState === 'checked_out' ? 'offline' : (currentAssignment ? 'idle' : 'offline')),
    health: 'healthy' as MachineHealth,
    healthScore: 95,
    terminalId: data.terminal?.terminalCode || String(data.terminalId),
    terminalName: data.terminal?.terminalCode || (data.terminal as any)?.name,
    runningHours: 0,
    temperature: 30,
    powerConsumption: 100,
    currentAssignment,
    currentBundle: activeBundle ? {
      id: String(activeBundle.id),
      bundleNumber: activeBundle.bundleNumber,
      pieces: activeBundle.quantity || 0,
      completedPieces: activeBundle.completedQuantity || 0,
      status: activeBundle.status,
    } as any : undefined,
    todayTarget,
    todayCompleted,
    efficiency,
    currentOperation: currentAssignment?.operation,
    lastHeartbeat: new Date().toISOString(),
    purchaseDate: data.createdAt,
    maintenanceHistory: [],
    productionHistory: [],
    timeline: []
  };
};

export const machineService = {
  async getMachines() {
    const [machinesRes, attendanceRes] = await Promise.all([
      apiClient.get<{ success: boolean; data: { data: MachineAPIResponse[] } }>('/machines?limit=2000'),
      apiClient.get('/attendance/today').catch(() => ({ data: { data: [] } })),
    ]);
    const rawAttendances = attendanceRes.data?.data || attendanceRes.data || [];
    const latestAttByWorker = new Map<number, any>();
    if (Array.isArray(rawAttendances)) {
      rawAttendances.forEach((att: any) => {
        if (att.workerId) {
          const existing = latestAttByWorker.get(att.workerId);
          if (!existing || new Date(att.tapTime) > new Date(existing.tapTime)) {
            latestAttByWorker.set(att.workerId, att);
          }
        }
      });
    }

    const machinesList = machinesRes.data.data?.data || machinesRes.data.data || [];
    return machinesList.map((m: any) => {
      const activeWorkerId = m.assignments?.[0]?.workerId || m.productionTasks?.[0]?.workerId;
      const latestAtt = activeWorkerId ? latestAttByWorker.get(activeWorkerId) : null;
      return mapMachineAPIToUI(m, latestAtt);
    });
  },

  async getMachine(id: string) {
    let machine: MachineAPIResponse | undefined;
    try {
      const { data } = await apiClient.get<any>(`/machines?machineCode=${encodeURIComponent(id)}`);
      const list = Array.isArray(data?.data?.data) ? data.data.data : (Array.isArray(data?.data) ? data.data : (Array.isArray(data) ? data : []));
      machine = list.find((m: any) => m.machineCode === id || String(m.id) === String(id));
    } catch {}

    if (!machine) {
      try {
        const { data } = await apiClient.get<any>('/machines?limit=200');
        const list = Array.isArray(data?.data?.data) ? data.data.data : (Array.isArray(data?.data) ? data.data : (Array.isArray(data) ? data : []));
        machine = list.find((m: any) => m.machineCode === id || String(m.id) === String(id));
      } catch {}
    }

    if (!machine) throw new Error("Machine not found");

    let latestAttendance = null;
    if (machine.assignments && machine.assignments.length > 0 && machine.assignments[0].workerId) {
      try {
        const { data: attRes } = await apiClient.get(`/attendance/today`);
        const workerAtts = (attRes?.data || []).filter((a: any) => a.workerId === machine.assignments![0].workerId);
        if (workerAtts.length > 0) {
          latestAttendance = workerAtts.sort((a: any, b: any) => new Date(b.tapTime).getTime() - new Date(a.tapTime).getTime())[0];
        }
      } catch {}
    }

    return mapMachineAPIToUI(machine, latestAttendance);
  },

  async createMachine(machine: MachineFormData) {
    const payload = {
      machineCode: machine.machineId,
      machineName: machine.name,
      departmentId: DEPT_MAP[machine.department] || 1,
      machineTypeId: MACHINE_TYPE_MAP[machine.type] || 1,
      terminalId: machine.terminalId ? parseInt(machine.terminalId) || 1 : 1,
      status: 'ACTIVE',
      ...(machine.room && machine.room !== "none" && { roomId: parseInt(machine.room) })
    };
    
    const { data } = await apiClient.post<{ success: boolean; data: MachineAPIResponse }>('/machines', payload);
    return data.data;
  },

  async updateMachine(id: string, machine: Partial<MachineFormData>) {
    const { data: searchData } = await apiClient.get<any>(`/machines?limit=200`);
    const list = Array.isArray(searchData?.data?.data) ? searchData.data.data : (Array.isArray(searchData?.data) ? searchData.data : []);
    const target = list.find((m: any) => m.machineCode === id || String(m.id) === String(id));
    if (!target) throw new Error("Machine not found");

    const payload: any = {};
    if (machine.name) payload.machineName = machine.name;
    if (machine.department) payload.departmentId = DEPT_MAP[machine.department] || target.departmentId;
    if (machine.type) payload.machineTypeId = MACHINE_TYPE_MAP[machine.type] || target.machineTypeId;

    const { data } = await apiClient.put<{ success: boolean; data: MachineAPIResponse }>(`/machines/${target.id}`, payload);
    return data.data;
  },

  async deleteMachine(id: string) {
    const { data: searchData } = await apiClient.get<any>(`/machines?limit=200`);
    const list = Array.isArray(searchData?.data?.data) ? searchData.data.data : (Array.isArray(searchData?.data) ? searchData.data : []);
    const target = list.find((m: any) => m.machineCode === id || String(m.id) === String(id));
    if (!target) throw new Error("Machine not found");

    const { data } = await apiClient.patch<{ success: boolean; data: MachineAPIResponse }>(`/machines/${target.id}/status`, {
      status: 'INACTIVE'
    });
    return data.data;
  },

  async assignRoom(id: number, assignmentData: { roomId: number | null, rowIndex: number | null, positionIndex: number | null }) {
    const { data } = await apiClient.post<{ success: boolean; data: MachineAPIResponse }>(`/machines/${id}/assign-room`, assignmentData);
    return data.data;
  }
};

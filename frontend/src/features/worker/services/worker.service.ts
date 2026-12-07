import apiClient from '@/services/axios';
import type { WorkerData, WorkerFormData, WorkerStatus } from '../types/worker.types';

// Interface for Backend Response
export interface WorkerAPIResponse {
  id: number;
  employeeCode: string;
  nfcCardId: string;
  firstName: string;
  lastName: string;
  designation?: string;
  departmentId: number;
  gradeId: number;
  status: string;
  department: {
    id: number;
    name: string;
    code: string;
  };
  grade: {
    id: number;
    code: string;
    name: string;
  };
  skills?: Array<{
    skill: {
      name: string;
    }
  }>;
  assignments?: Array<{
    machine?: { machineCode: string };
    operation?: { operationName: string };
    machineId?: number;
    operationId?: number;
  }>;
  createdAt: string;
  updatedAt: string;
}

// Temporary static mappings to map Frontend string selections to Backend IDs 
// In a full production app, these would be dynamic lookups
const DEPT_MAP: Record<string, number> = {
  'Sewing': 1,
  'Stitching': 1,
  'Cutting': 2,
  'Finishing': 3,
  'Packing': 4,
  'Quality Control': 5,
  'Quality': 5,
  'QC': 5,
  'Maintenance': 6,
  'Store': 7,
  'Management': 8,
};

const GRADE_MAP: Record<string, number> = {
  'A': 1,
  'B': 2,
  'C': 3,
  'D': 4,
};

// Map backend API data to frontend UI format
export const mapWorkerAPIToUI = (data: WorkerAPIResponse, attendanceLogs: any[] = []): WorkerData => {
  let todayCheckIn: string | undefined = undefined;
  let todayCheckOut: string | undefined = undefined;
  let attendanceState: 'present' | 'checked_out' | 'assigned_not_present' = 'assigned_not_present';

  const sortedLogs = [...attendanceLogs].sort(
    (a, b) => new Date(b.tapTime || 0).getTime() - new Date(a.tapTime || 0).getTime()
  );
  const latestTodayTap = sortedLogs.find(
    (att: any) => new Date(att.tapTime).toDateString() === new Date().toDateString()
  );
  const isCheckedInToday =
    latestTodayTap?.attendanceType === 'IN' || latestTodayTap?.attendanceType === 'CHECK_IN';

  if (latestTodayTap) {
    if (latestTodayTap.attendanceType === 'IN' || latestTodayTap.attendanceType === 'CHECK_IN') {
      attendanceState = 'present';
    } else if (latestTodayTap.attendanceType === 'OUT' || latestTodayTap.attendanceType === 'CHECK_OUT') {
      attendanceState = 'checked_out';
    }
  }

  const mappedAttendanceRecords = sortedLogs.map((att: any) => {
    const isToday = new Date(att.tapTime).toDateString() === new Date().toDateString();
    if (isToday) {
      if ((att.attendanceType === 'IN' || att.attendanceType === 'CHECK_IN') && !todayCheckIn) {
        todayCheckIn = att.tapTime;
      }
      if ((att.attendanceType === 'OUT' || att.attendanceType === 'CHECK_OUT') && !todayCheckOut) {
        todayCheckOut = att.tapTime;
      }
    }

    return {
      date: new Date(att.tapTime).toLocaleDateString(),
      status: att.attendanceType === 'IN' ? ('present' as const) : ('absent' as const),
      checkIn: att.attendanceType === 'IN' ? new Date(att.tapTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : undefined,
      checkOut: att.attendanceType === 'OUT' ? new Date(att.tapTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : undefined,
      workingHours: 8,
    };
  });

  const history = attendanceLogs.map((att: any, idx: number) => ({
    id: `hist-${att.id || idx}`,
    date: new Date(att.tapTime).toLocaleDateString(),
    operationName: att.assignment?.operation?.operationName || (data as any).productionTasks?.[0]?.operation?.name || (data.assignments?.[0] as any)?.operation?.operationName || 'Sewing / Assembly',
    productionOrder: (data as any).productionTasks?.[0]?.productionOrder?.orderNumber || 'PO-1001',
    projectName: (data as any).productionTasks?.[0]?.productionOrder?.styleName || 'Garment Style',
    machineCode: att.machine?.machineCode || (data.assignments?.[0]?.machine as any)?.machineCode || 'M-101',
    startTime: att.attendanceType === 'IN' ? new Date(att.tapTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : undefined,
    endTime: att.attendanceType === 'OUT' ? new Date(att.tapTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : undefined,
    status: att.attendanceType === 'IN' ? 'IN_PROGRESS' : 'COMPLETED',
  }));

  const assignmentObj = data.assignments && data.assignments.length > 0 ? data.assignments[0] : null;
  const taskObj = (data as any).productionTasks && (data as any).productionTasks.length > 0 ? (data as any).productionTasks[0] : null;

  const currentAssignment = (assignmentObj || taskObj) ? {
    machineId: assignmentObj?.machine?.machineCode || taskObj?.machine?.machineCode || `MAC-${assignmentObj?.machineId || taskObj?.machineId || ''}`,
    operation: taskObj?.operation?.operationName || (taskObj?.operation as any)?.name || assignmentObj?.operation?.operationName || (assignmentObj?.operation as any)?.name || 'Assigned Operation',
    project: taskObj?.productionOrder?.styleName || 'N/A',
    productionOrder: taskObj?.productionOrder?.orderNumber || 'N/A',
    department: taskObj?.department?.name || data.department?.name || 'General',
    status: 'active' as const,
    assignedAt: new Date((assignmentObj as any)?.assignedAt || taskObj?.createdAt || new Date()),
    checkInTime: todayCheckIn,
    checkOutTime: todayCheckOut,
    attendanceState,
  } : undefined;

  return {
    id: data.employeeCode, // UI uses employeeCode as ID in many places
    rawId: data.id,
    dbId: data.id,
    employeeCode: data.employeeCode,
    firstName: data.firstName,
    lastName: data.lastName,
    designation: data.designation || 'Operator',
    department: data.department?.name || 'Unknown',
    grade: (data.grade?.code || 'C') as any,
    primarySkill: data.skills && data.skills.length > 0 ? data.skills[0].skill.name : 'Unassigned',
    secondarySkills: data.skills && data.skills.length > 1 ? data.skills.slice(1).map(s => s.skill.name) : [],
    shift: (assignmentObj as any)?.shift?.shiftName || 'General Shift',
    nfcCardId: data.nfcCardId || '',
    phone: (data as any).phone || '',
    email: (data as any).email || '',
    gender: (data as any).gender || '',
    emergencyContactName: (data as any).emergencyContactName || '',
    emergencyContactPhone: (data as any).emergencyContactPhone || '',
    bloodGroup: (data as any).bloodGroup || '',
    currentAssignment,
    joiningDate: new Date(data.createdAt),
    status: (data.status?.toLowerCase() || 'active') as WorkerStatus,
    attendanceStatus: ((data as any).attendanceStatus || 'PRESENT').toUpperCase(),
    isEligibleProduction: (data as any).isEligibleProduction !== false,
    isCheckedInToday,
    createdAt: new Date(data.createdAt),
    updatedAt: new Date(data.updatedAt),
    
    attendanceRecords: mappedAttendanceRecords,
    productionHistory: [],
    timeline: [],
    history,
    todayCheckIn,
    todayCheckOut,
  };
};

export const workerService = {
  async getWorkers() {
    const [workersRes, attendanceRes] = await Promise.all([
      apiClient.get<{ success: boolean; data: { data: WorkerAPIResponse[] } }>('/workers?limit=2000'),
      apiClient.get('/attendance/today').catch(() => ({ data: { data: [] } }))
    ]);
    const rawAttendances = attendanceRes.data?.data || attendanceRes.data || [];
    const workersList = workersRes.data.data?.data || workersRes.data.data || [];
    return workersList.map((w: WorkerAPIResponse) => {
      const workerAtts = Array.isArray(rawAttendances)
        ? rawAttendances.filter((a: any) => a.workerId === w.id)
        : [];
      return mapWorkerAPIToUI(w, workerAtts);
    });
  },

  async getWorker(id: string): Promise<WorkerData> {
    let worker: WorkerAPIResponse | undefined;
    try {
      const { data } = await apiClient.get<any>(`/workers?search=${encodeURIComponent(id)}`);
      const list = Array.isArray(data?.data?.data) ? data.data.data : (Array.isArray(data?.data) ? data.data : (Array.isArray(data) ? data : []));
      worker = list.find((w: any) => w.employeeCode === id || String(w.id) === String(id) || String(w.nfcCardId) === String(id));
    } catch {}

    // Fallback: fetch all workers if not found via search query
    if (!worker) {
      try {
        const { data } = await apiClient.get<any>('/workers?limit=200');
        const list = Array.isArray(data?.data?.data) ? data.data.data : (Array.isArray(data?.data) ? data.data : (Array.isArray(data) ? data : []));
        worker = list.find((w: any) => w.employeeCode === id || String(w.id) === String(id) || String(w.nfcCardId) === String(id));
      } catch {}
    }

    if (!worker) {
      const fallbackAPI: WorkerAPIResponse = {
        id: 0,
        employeeCode: id,
        nfcCardId: id.replace('OP-', ''),
        firstName: "Operator",
        lastName: id.replace('OP-', ''),
        departmentId: 1,
        gradeId: 1,
        status: "ACTIVE",
        department: { id: 1, name: "Sewing Department", code: "SEW" },
        grade: { id: 1, code: "A", name: "Grade A" },
        skills: [{ skill: { name: "Single Needle Lockstitch" } }],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      return mapWorkerAPIToUI(fallbackAPI, []);
    }

    let attendanceLogs: any[] = [];
    try {
      const { data: attRes } = await apiClient.get(`/attendance/worker/${worker.id}`);
      attendanceLogs = attRes?.data || [];
    } catch {}

    return mapWorkerAPIToUI(worker, attendanceLogs);
  },

  async createWorker(worker: WorkerFormData) {
    let resolvedDeptId = 1;
    if (typeof worker.department === 'number') {
      resolvedDeptId = worker.department;
    } else if (DEPT_MAP[worker.department]) {
      resolvedDeptId = DEPT_MAP[worker.department];
    } else if (!isNaN(Number(worker.department))) {
      resolvedDeptId = Number(worker.department);
    }

    const payload = {
      employeeCode: worker.employeeCode,
      firstName: worker.firstName,
      lastName: worker.lastName,
      designation: worker.designation || "Operator",
      nfcCardId: worker.nfcCardId || worker.employeeCode,
      departmentId: resolvedDeptId,
      gradeId: GRADE_MAP[worker.grade] || 3,
      status: (worker.status?.toUpperCase() || 'ACTIVE') as any,
      // optional fields that backend might accept
      email: worker.email || `${worker.firstName.toLowerCase()}.${worker.lastName.toLowerCase()}@factory.com`,
      phone: worker.phone || "0000000000",
      joiningDate: worker.joiningDate ? worker.joiningDate.toISOString() : new Date().toISOString(),
    };
    
    const { data } = await apiClient.post<{ success: boolean; data: WorkerAPIResponse }>('/workers', payload);
    // Return mapped data (but we might need to fetch again to get relations like dept name, 
    // assuming backend returns them in create response or we handle it via refetch)
    return data.data;
  },

  async updateWorker(id: string, worker: Partial<WorkerFormData>) {
    // Need to find numeric ID first
    const { data: searchData } = await apiClient.get<any>(`/workers?limit=200`);
    const list = Array.isArray(searchData?.data?.data) ? searchData.data.data : (Array.isArray(searchData?.data) ? searchData.data : []);
    const target = list.find((w: any) => w.employeeCode === id || String(w.id) === String(id));
    if (!target) throw new Error("Worker not found");

    const payload: any = {};
    if (worker.firstName) payload.firstName = worker.firstName;
    if (worker.lastName) payload.lastName = worker.lastName;
    if (worker.designation) payload.designation = worker.designation;
    if (worker.department) {
      payload.departmentId = typeof worker.department === 'number'
        ? worker.department
        : DEPT_MAP[worker.department] || (!isNaN(Number(worker.department)) ? Number(worker.department) : target.departmentId);
    }
    if (worker.grade) payload.gradeId = GRADE_MAP[worker.grade] || target.gradeId;
    if (worker.nfcCardId) payload.nfcCardId = worker.nfcCardId;

    const { data } = await apiClient.put<{ success: boolean; data: WorkerAPIResponse }>(`/workers/${target.id}`, payload);
    return data.data;
  },

  async deleteWorker(id: string) {
    // Soft delete / change status to terminated/inactive
    const { data: searchData } = await apiClient.get<any>(`/workers?limit=200`);
    const list = Array.isArray(searchData?.data?.data) ? searchData.data.data : (Array.isArray(searchData?.data) ? searchData.data : []);
    const target = list.find((w: any) => w.employeeCode === id || String(w.id) === String(id));
    if (!target) throw new Error("Worker not found");

    const { data } = await apiClient.patch<{ success: boolean; data: WorkerAPIResponse }>(`/workers/${target.id}/status`, {
      status: 'INACTIVE'
    });
    return data.data;
  },

  async updateAttendanceStatus(id: string | number, attendanceStatus: 'PRESENT' | 'ON_LEAVE' | 'ABSENT') {
    let numericId = Number(id);
    if (isNaN(numericId) || numericId <= 0) {
      const { data: searchData } = await apiClient.get<any>(`/workers?limit=500`);
      const list = Array.isArray(searchData?.data?.data) ? searchData.data.data : (Array.isArray(searchData?.data) ? searchData.data : []);
      const target = list.find((w: any) => w.employeeCode === String(id) || String(w.id) === String(id));
      if (!target) throw new Error('Worker not found');
      numericId = target.id;
    }

    const { data } = await apiClient.put<{ success: boolean; data: WorkerAPIResponse }>(`/workers/${numericId}`, {
      attendanceStatus,
    });
    return data.data;
  }
};

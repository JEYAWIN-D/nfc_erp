export interface QCStaff {
  id: number;
  staffId: string;
  name: string;
  phone?: string | null;
  email?: string | null;
  designation: string;
  factoryName: string;
  unitName: string;
  hallName?: string | null;
  floorId?: number | null;
  floor?: {
    id: number;
    name: string;
    floorNumber: number;
  } | null;
  assignedShiftId?: number | null;
  assignedShift?: {
    id: number;
    shiftCode: string;
    shiftName: string;
    startTime: string;
    endTime: string;
  } | null;
  nfcCardId?: string | null;
  employmentStatus: 'PERMANENT' | 'CONTRACT' | 'PROBATION' | string;
  joiningDate: string;
  status: 'ACTIVE' | 'INACTIVE';
  remarks?: string | null;
  createdAt: string;
  updatedAt: string;
  allocations?: Array<{
    id: number;
    status: string;
    productionOrderId: number;
    productionOrder?: {
      id: number;
      orderNumber: string;
      styleName: string;
      buyerName: string;
    };
    shift?: {
      shiftName: string;
    };
  }>;
  inspectionSessions?: Array<any>;
  defectsDetected?: Array<any>;
  _count?: {
    allocations: number;
    inspectionSessions: number;
    defectsDetected: number;
  };
}

export interface QCStaffStats {
  totalStaff: number;
  activeStaff: number;
  inactiveStaff: number;
  allocatedCount: number;
  availableCount: number;
}

export interface CreateQCStaffInput {
  staffId: string;
  name: string;
  phone?: string;
  email?: string;
  designation?: string;
  factoryName?: string;
  unitName?: string;
  hallName?: string;
  floorId?: number | null;
  assignedShiftId?: number | null;
  nfcCardId?: string;
  employmentStatus?: string;
  joiningDate?: string;
  status?: 'ACTIVE' | 'INACTIVE';
  remarks?: string;
}

export interface UpdateQCStaffInput {
  name?: string;
  phone?: string;
  email?: string;
  designation?: string;
  factoryName?: string;
  unitName?: string;
  hallName?: string;
  floorId?: number | null;
  assignedShiftId?: number | null;
  nfcCardId?: string;
  employmentStatus?: string;
  joiningDate?: string;
  status?: 'ACTIVE' | 'INACTIVE';
  remarks?: string;
}

export interface QCStaffFilter {
  search?: string;
  status?: string;
  unitName?: string;
  assignedShiftId?: number;
  floorId?: number;
  designation?: string;
  employmentStatus?: string;
}

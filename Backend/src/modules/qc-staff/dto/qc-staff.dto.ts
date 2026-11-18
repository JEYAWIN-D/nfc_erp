export interface CreateQCStaffDTO {
  staffId: string;
  name: string;
  phone?: string;
  email?: string;
  designation?: string;
  factoryName?: string;
  unitName?: string;
  hallName?: string;
  floorId?: number;
  assignedShiftId?: number;
  nfcCardId?: string;
  employmentStatus?: string;
  joiningDate?: string | Date;
  status?: 'ACTIVE' | 'INACTIVE';
  remarks?: string;
}

export interface UpdateQCStaffDTO {
  name?: string;
  phone?: string;
  email?: string;
  designation?: string;
  factoryName?: string;
  unitName?: string;
  hallName?: string;
  floorId?: number | null;
  assignedShiftId?: number | null;
  nfcCardId?: string | null;
  employmentStatus?: string;
  joiningDate?: string | Date;
  status?: 'ACTIVE' | 'INACTIVE';
  remarks?: string;
}

export interface QCStaffFilterDTO {
  search?: string;
  status?: string;
  unitName?: string;
  assignedShiftId?: number;
  floorId?: number;
  designation?: string;
  employmentStatus?: string;
}

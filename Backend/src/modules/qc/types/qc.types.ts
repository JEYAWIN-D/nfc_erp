export interface QCStaffAllocationDTO {
  id?: number;
  productionOrderId: number;
  qcStaffId: number;
  shiftId?: number | null;
  startDate?: string | Date;
  endDate?: string | Date | null;
  status?: 'ACTIVE' | 'INACTIVE';
  unitName?: string | null;
  floorId?: number | null;
  roomId?: number | null;
  machineArea?: string | null;
  positions?: string[];
  responsibilities?: string[];
  remarks?: string | null;
}

export interface QCStaffSwapDTO {
  allocationId: number;
  newWorkerId: number;
  reason: string;
  approvedBy?: string | null;
}

export interface QCStaffTransferDTO {
  allocationId: number;
  unitName?: string | null;
  floorId?: number | null;
  roomId?: number | null;
  machineArea?: string | null;
  positions?: string[];
  reason: string;
  approvedBy?: string | null;
}

export interface QCTapEventDTO {
  nfcCardId: string;
  readerId?: string | null;
  deviceId?: string | null;
  idempotencyKey?: string | null;
  locationHint?: {
    unitName?: string | null;
    floorId?: number | null;
    roomId?: number | null;
    machineArea?: string | null;
    position?: string | null;
  };
}

export interface QCSubmitInspectionDTO {
  totalChecked: number;
  verifiedQty: number;
  defectiveQty: number;
  reworkQty: number;
  rejectedQty: number;
  overallResult: 'PASS' | 'FAIL' | 'PARTIAL' | 'REWORK' | 'HOLD' | 'REJECTED';
  remarks?: string | null;
  inspectionType?: string | null;
  defects?: Array<{
    categoryId?: number | null;
    categoryName: string;
    severity: 'MINOR' | 'MAJOR' | 'CRITICAL';
    defectQty: number;
    garmentLocation?: string | null;
    description?: string | null;
    responsiblePersonId?: number | null;
  }>;
}

export interface QCSupervisorCloseDTO {
  reason: string;
  supervisorName: string;
  forcedResult?: string | null;
  remarks?: string | null;
}

export interface QCDefectUpdateDTO {
  status: 'OPEN' | 'ASSIGNED' | 'UNDER_CORRECTION' | 'READY_FOR_REINSPECTION' | 'REINSPECTED' | 'RESOLVED' | 'REJECTED' | 'CLOSED';
  correctiveAction?: string | null;
  reworkNotes?: string | null;
  reinspectionResult?: string | null;
  responsiblePersonId?: number | null;
}

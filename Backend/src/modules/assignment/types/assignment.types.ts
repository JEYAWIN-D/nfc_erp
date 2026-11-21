import { AssignmentStatus } from "@prisma/client";

export interface AssignmentSearchParams {
  workerId?: number;
  machineId?: number;
  operationId?: number;
  shiftId?: number;
  status?: AssignmentStatus;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}

export interface CreateAssignmentDto {
  workerId: number | string;
  machineId: number | string;
  operationId: number | string;
  shiftId: number | string;
  assignedBy?: string | null;
  remarks?: string | null;
}

export interface UpdateAssignmentDto {
  assignedBy?: string;
  remarks?: string;
}

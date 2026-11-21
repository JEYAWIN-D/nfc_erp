import { RecordStatus } from "@prisma/client";

export interface WorkerSearchParams {
  employeeCode?: string;
  name?: string;
  departmentId?: number;
  gradeId?: number;
  status?: RecordStatus;
  designation?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}

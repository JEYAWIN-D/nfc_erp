export type DepartmentStatus = "ACTIVE" | "INACTIVE";

export interface DepartmentSummary {
  id: string;
  name: string;
  workerCount: number;
  activeOrderCount: number;
}

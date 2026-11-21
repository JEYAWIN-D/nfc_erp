export type { CreateDepartmentDTO, UpdateDepartmentDTO } from "../validation/department.validation";

export interface DepartmentResponseDTO {
  id: string;
  name: string;
  code?: string;
  description: string | null;
  status?: string;
  createdAt: Date;
  updatedAt: Date;
}

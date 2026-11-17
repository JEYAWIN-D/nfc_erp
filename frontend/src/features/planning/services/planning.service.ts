import apiClient from "@/services/axios";
import type {
  PlanningDashboardMetrics,
  ProductionTask,
  CreateTaskPayload,
  UpdateTaskPayload,
  SplitTaskPayload,
  TransferTaskPayload,
  CompleteTaskPayload,
  ReopenTaskPayload,
  AllocationHistoryItem,
} from "../types/planning.types";

export const planningService = {
  getDashboardMetrics: async (): Promise<PlanningDashboardMetrics> => {
    const res = await apiClient.get("/planning/dashboard");
    return res.data;
  },

  getAllTasks: async (filters?: { productionOrderId?: number; status?: string }): Promise<ProductionTask[]> => {
    const res = await apiClient.get("/planning/tasks", { params: filters });
    return res.data;
  },

  getTaskById: async (id: number): Promise<ProductionTask> => {
    const res = await apiClient.get(`/planning/tasks/${id}`);
    return res.data;
  },

  createTask: async (data: CreateTaskPayload): Promise<ProductionTask> => {
    const res = await apiClient.post("/planning/tasks", data);
    return res.data;
  },

  updateTask: async (id: number, data: UpdateTaskPayload): Promise<ProductionTask> => {
    const res = await apiClient.patch(`/planning/tasks/${id}`, data);
    return res.data;
  },

  deleteTask: async (id: number, reason?: string): Promise<{ success: boolean; message: string }> => {
    const res = await apiClient.delete(`/planning/tasks/${id}`, { data: { reason } });
    return res.data;
  },

  splitTask: async (id: number, data: SplitTaskPayload): Promise<{ success: boolean; message: string; originalTask: ProductionTask; splitTask: ProductionTask }> => {
    const res = await apiClient.post(`/planning/tasks/${id}/split`, data);
    return res.data;
  },

  transferTask: async (id: number, data: TransferTaskPayload): Promise<{ success: boolean; message: string; task: ProductionTask }> => {
    const res = await apiClient.post(`/planning/tasks/${id}/transfer`, data);
    return res.data;
  },

  completeTask: async (id: number, data: CompleteTaskPayload): Promise<{ success: boolean; message: string; task: ProductionTask }> => {
    const res = await apiClient.post(`/planning/tasks/${id}/complete`, data);
    return res.data;
  },

  reopenTask: async (id: number, data: ReopenTaskPayload): Promise<{ success: boolean; message: string; task: ProductionTask }> => {
    const res = await apiClient.post(`/planning/tasks/${id}/reopen`, data);
    return res.data;
  },

  getAllocationHistory: async (orderId: number): Promise<AllocationHistoryItem[]> => {
    const res = await apiClient.get(`/planning/history/order/${orderId}`);
    return res.data?.data || res.data || [];
  },

  getResourceAvailability: async () => {
    const res = await apiClient.get("/planning/resources");
    return res.data;
  },

  runAutoScheduler: async (id: number) => {
    const res = await apiClient.post(`/planning/scheduler/auto/${id}`);
    return res.data;
  },

  publishPlan: async (data: any) => {
    const res = await apiClient.post("/planning/publish", data);
    return res.data;
  },

  getHistory: async () => {
    const res = await apiClient.get("/planning/history");
    return res.data;
  },
};

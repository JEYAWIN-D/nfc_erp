import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { shiftService } from "../services/shift.service";

export const SHIFT_QUERY_KEYS = {
  all: ["shifts"] as const,
  lists: () => [...SHIFT_QUERY_KEYS.all, "list"] as const,
  details: (id?: number | string) => [...SHIFT_QUERY_KEYS.all, "detail", id] as const,
  monitoringDashboard: (shiftId?: number, date?: string) =>
    [...SHIFT_QUERY_KEYS.all, "monitoring", "dashboard", shiftId, date] as const,
  monitoringHierarchy: (shiftId?: number) =>
    [...SHIFT_QUERY_KEYS.all, "monitoring", "hierarchy", shiftId] as const,
  monitoringStaff: (shiftId?: number, date?: string) =>
    [...SHIFT_QUERY_KEYS.all, "monitoring", "staff", shiftId, date] as const,
  monitoringBundles: (shiftId?: number, orderId?: number) =>
    [...SHIFT_QUERY_KEYS.all, "monitoring", "bundles", shiftId, orderId] as const,
  monitoringQC: (shiftId?: number, date?: string) =>
    [...SHIFT_QUERY_KEYS.all, "monitoring", "qc", shiftId, date] as const,
  handovers: (params?: any) => [...SHIFT_QUERY_KEYS.all, "handovers", params] as const,
  schedules: (params?: any) => [...SHIFT_QUERY_KEYS.all, "schedules", params] as const,
  downtimes: (params?: any) => [...SHIFT_QUERY_KEYS.all, "downtimes", params] as const,
  alerts: (params?: any) => [...SHIFT_QUERY_KEYS.all, "alerts", params] as const,
  report: (shiftId: number, date?: string) => [...SHIFT_QUERY_KEYS.all, "report", shiftId, date] as const,
};

export function useShiftDashboard(shiftId?: number, date?: string) {
  return useQuery({
    queryKey: SHIFT_QUERY_KEYS.monitoringDashboard(shiftId, date),
    queryFn: () => shiftService.getMonitoringDashboard(shiftId, date),
    refetchInterval: 15000,
  });
}

export function useShiftHierarchy(shiftId?: number) {
  return useQuery({
    queryKey: SHIFT_QUERY_KEYS.monitoringHierarchy(shiftId),
    queryFn: () => shiftService.getMonitoringHierarchy(shiftId),
    refetchInterval: 20000,
  });
}

export function useShiftStaff(shiftId?: number, date?: string) {
  return useQuery({
    queryKey: SHIFT_QUERY_KEYS.monitoringStaff(shiftId, date),
    queryFn: () => shiftService.getMonitoringStaff(shiftId, date),
    refetchInterval: 15000,
  });
}

export function useShiftBundles(shiftId?: number, orderId?: number) {
  return useQuery({
    queryKey: SHIFT_QUERY_KEYS.monitoringBundles(shiftId, orderId),
    queryFn: () => shiftService.getMonitoringBundles(shiftId, orderId),
    refetchInterval: 15000,
  });
}

export function useShiftQC(shiftId?: number, date?: string) {
  return useQuery({
    queryKey: SHIFT_QUERY_KEYS.monitoringQC(shiftId, date),
    queryFn: () => shiftService.getMonitoringQC(shiftId, date),
    refetchInterval: 15000,
  });
}

export function useShiftHandovers(params?: any) {
  return useQuery({
    queryKey: SHIFT_QUERY_KEYS.handovers(params),
    queryFn: () => shiftService.getHandovers(params),
    staleTime: 10000,
  });
}

export function useShiftSchedules(params?: any) {
  return useQuery({
    queryKey: SHIFT_QUERY_KEYS.schedules(params),
    queryFn: () => shiftService.getSchedules(params),
    staleTime: 15000,
  });
}

export function useShiftDowntimes(params?: any) {
  return useQuery({
    queryKey: SHIFT_QUERY_KEYS.downtimes(params),
    queryFn: () => shiftService.getDowntimes(params),
    refetchInterval: 10000,
  });
}

export function useShiftAlerts(params?: any) {
  return useQuery({
    queryKey: SHIFT_QUERY_KEYS.alerts(params),
    queryFn: () => shiftService.getAlerts(params),
    refetchInterval: 10000,
  });
}

export function useShiftSummaryReport(shiftId: number, date?: string) {
  return useQuery({
    queryKey: SHIFT_QUERY_KEYS.report(shiftId, date),
    queryFn: () => shiftService.getShiftSummaryReport(shiftId, date),
    enabled: !!shiftId,
  });
}

export function useShiftMutations() {
  const queryClient = useQueryClient();

  const createSchedule = useMutation({
    mutationFn: (payload: any) => shiftService.createSchedule(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: SHIFT_QUERY_KEYS.all });
      toast.success("Shift production schedule created successfully");
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || err.message || "Failed to create schedule");
    },
  });

  const deleteSchedule = useMutation({
    mutationFn: (id: number) => shiftService.deleteSchedule(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: SHIFT_QUERY_KEYS.all });
      toast.success("Schedule cancelled successfully");
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || "Failed to cancel schedule");
    },
  });

  const createDowntime = useMutation({
    mutationFn: (payload: any) => shiftService.createDowntime(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: SHIFT_QUERY_KEYS.all });
      toast.success("Machine downtime recorded");
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || "Failed to record downtime");
    },
  });

  const resolveDowntime = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: any }) =>
      shiftService.resolveDowntime(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: SHIFT_QUERY_KEYS.all });
      toast.success("Machine downtime resolved & back online");
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || "Failed to resolve downtime");
    },
  });

  const reallocateStaff = useMutation({
    mutationFn: (payload: any) => shiftService.reallocateStaff(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: SHIFT_QUERY_KEYS.all });
      toast.success("Worker successfully reallocated across shifts");
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || "Failed to reallocate worker");
    },
  });

  const createHandover = useMutation({
    mutationFn: (payload: any) => shiftService.createHandover(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: SHIFT_QUERY_KEYS.all });
      toast.success("Shift handover report submitted successfully");
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || "Failed to submit handover");
    },
  });

  const acknowledgeHandover = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: any }) =>
      shiftService.acknowledgeHandover(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: SHIFT_QUERY_KEYS.all });
      toast.success("Shift handover acknowledged by incoming supervisor");
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || "Failed to acknowledge handover");
    },
  });

  const createAlert = useMutation({
    mutationFn: (payload: any) => shiftService.createAlert(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: SHIFT_QUERY_KEYS.all });
      toast.success("Alert created");
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || "Failed to create alert");
    },
  });

  const resolveAlert = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: any }) =>
      shiftService.resolveAlert(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: SHIFT_QUERY_KEYS.all });
      toast.success("Alert resolved successfully");
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || "Failed to resolve alert");
    },
  });

  return {
    createSchedule,
    deleteSchedule,
    createDowntime,
    resolveDowntime,
    reallocateStaff,
    createHandover,
    acknowledgeHandover,
    createAlert,
    resolveAlert,
  };
}

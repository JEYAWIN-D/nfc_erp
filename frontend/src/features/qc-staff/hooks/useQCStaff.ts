import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { qcStaffService } from '../services/qc-staff.service';
import type { QCStaffFilter, CreateQCStaffInput, UpdateQCStaffInput } from '../types/qc-staff.types';

export const QC_STAFF_KEYS = {
  all: ['qc-staff'] as const,
  lists: () => [...QC_STAFF_KEYS.all, 'list'] as const,
  list: (filters?: QCStaffFilter) => [...QC_STAFF_KEYS.lists(), filters] as const,
  available: (shiftId?: number) => [...QC_STAFF_KEYS.all, 'available', shiftId] as const,
  details: () => [...QC_STAFF_KEYS.all, 'detail'] as const,
  detail: (id: number) => [...QC_STAFF_KEYS.details(), id] as const,
  stats: () => [...QC_STAFF_KEYS.all, 'stats'] as const,
};

export function useQCStaffList(filters?: QCStaffFilter) {
  return useQuery({
    queryKey: QC_STAFF_KEYS.list(filters),
    queryFn: () => qcStaffService.getAll(filters),
    staleTime: 30000,
  });
}

export function useAvailableQCStaff(shiftId?: number) {
  return useQuery({
    queryKey: QC_STAFF_KEYS.available(shiftId),
    queryFn: () => qcStaffService.getAvailable(shiftId),
    staleTime: 10000,
  });
}

export function useQCStaffStats() {
  return useQuery({
    queryKey: QC_STAFF_KEYS.stats(),
    queryFn: () => qcStaffService.getStats(),
    staleTime: 15000,
  });
}

export function useQCStaffDetails(id?: number) {
  return useQuery({
    queryKey: QC_STAFF_KEYS.detail(id!),
    queryFn: () => qcStaffService.getById(id!),
    enabled: !!id,
  });
}

export function useQCStaffMutations() {
  const queryClient = useQueryClient();

  const createMutation = useMutation({
    mutationFn: (payload: CreateQCStaffInput) => qcStaffService.create(payload),
    onSuccess: (data) => {
      toast.success(`QC Staff ${data.name} (${data.staffId}) created successfully`);
      queryClient.invalidateQueries({ queryKey: QC_STAFF_KEYS.all });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || err?.message || 'Failed to create QC Staff');
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: UpdateQCStaffInput }) =>
      qcStaffService.update(id, payload),
    onSuccess: (data) => {
      toast.success(`QC Staff ${data.name} updated successfully`);
      queryClient.invalidateQueries({ queryKey: QC_STAFF_KEYS.all });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || err?.message || 'Failed to update QC Staff');
    },
  });

  const updatePresenceMutation = useMutation({
    mutationFn: ({ id, attendanceStatus }: { id: number; attendanceStatus: 'PRESENT' | 'ON_LEAVE' | 'ABSENT' }) =>
      qcStaffService.updatePresence(id, attendanceStatus),
    onSuccess: (data, vars) => {
      toast.success(`${data.name} marked ${vars.attendanceStatus.replace('_', ' ')}`);
      queryClient.invalidateQueries({ queryKey: QC_STAFF_KEYS.all, refetchType: 'active' });
      queryClient.invalidateQueries({ queryKey: ['qc'], refetchType: 'active' });
      queryClient.invalidateQueries({ queryKey: ['planning'], refetchType: 'active' });
      queryClient.invalidateQueries({ queryKey: ['iot-demo-context'], refetchType: 'active' });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || err?.message || 'Failed to update QC Staff presence');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => qcStaffService.delete(id),
    onSuccess: () => {
      toast.success('QC Staff deactivated or deleted');
      queryClient.invalidateQueries({ queryKey: QC_STAFF_KEYS.all });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || err?.message || 'Failed to remove QC Staff');
    },
  });

  return {
    createStaff: createMutation.mutateAsync,
    updateStaff: updateMutation.mutateAsync,
    updatePresence: updatePresenceMutation.mutateAsync,
    deleteStaff: deleteMutation.mutateAsync,
    isCreating: createMutation.isPending,
    isUpdating: updateMutation.isPending,
    isUpdatingPresence: updatePresenceMutation.isPending,
    isDeleting: deleteMutation.isPending,
  };
}

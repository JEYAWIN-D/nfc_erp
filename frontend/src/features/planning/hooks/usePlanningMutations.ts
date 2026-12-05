import { useMutation, useQueryClient } from '@tanstack/react-query';
import { planningService } from '../services/planning.service';
import type { CreateTaskPayload, UpdateTaskPayload } from '../types/planning.types';

export function usePlanningMutations() {
  const queryClient = useQueryClient();

  const createTask = useMutation({
    mutationFn: (data: CreateTaskPayload) => planningService.createTask(data),
    onSuccess: () => Promise.all([
      queryClient.invalidateQueries({ queryKey: ['planning'], refetchType: 'active' }),
      queryClient.invalidateQueries({ queryKey: ['production-orders'], refetchType: 'active' }),
    ]),
  });

  const updateTask = useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateTaskPayload }) =>
      planningService.updateTask(id, data),
    onSuccess: () => Promise.all([
      queryClient.invalidateQueries({ queryKey: ['planning'], refetchType: 'active' }),
      queryClient.invalidateQueries({ queryKey: ['production-orders'], refetchType: 'active' }),
    ]),
  });

  const autoSchedule = useMutation({
    mutationFn: (id: number) => planningService.runAutoScheduler(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['planning'], refetchType: 'active' }),
  });

  const publishPlan = useMutation({
    mutationFn: (data: any) => planningService.publishPlan(data),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['planning'], refetchType: 'active' }),
        queryClient.invalidateQueries({ queryKey: ['production-orders'], refetchType: 'active' }),
        queryClient.invalidateQueries({ queryKey: ['order-traceability'], refetchType: 'active' }),
        queryClient.invalidateQueries({ queryKey: ['workers'], refetchType: 'active' }),
        queryClient.invalidateQueries({ queryKey: ['machines'], refetchType: 'active' }),
        queryClient.invalidateQueries({ queryKey: ['assignments'], refetchType: 'active' }),
        queryClient.invalidateQueries({ queryKey: ['bundles'], refetchType: 'active' }),
        queryClient.invalidateQueries({ queryKey: ['attendances'], refetchType: 'active' }),
        queryClient.invalidateQueries({ queryKey: ['tags'], refetchType: 'active' }),
        queryClient.invalidateQueries({ queryKey: ['stage-logs'], refetchType: 'active' }),
        queryClient.invalidateQueries({ queryKey: ['qc-checks'], refetchType: 'active' }),
        queryClient.invalidateQueries({ queryKey: ['qc'], refetchType: 'active' }),
        queryClient.invalidateQueries({ queryKey: ['shifts'], refetchType: 'active' }),
        queryClient.invalidateQueries({ queryKey: ['shift-monitoring'], refetchType: 'active' }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'], refetchType: 'active' }),
        queryClient.invalidateQueries({ queryKey: ['dashboardOverview'], refetchType: 'active' }),
        queryClient.invalidateQueries({ queryKey: ['iot-demo-context'], refetchType: 'active' }),
        queryClient.invalidateQueries({ queryKey: ['reports'], refetchType: 'active' }),
      ]);
      import('@/features/machine/store/machine.store').then(m => {
        m.useMachineStore.getState().triggerRefresh();
      });
    },
  });

  return { createTask, updateTask, autoSchedule, publishPlan };
}

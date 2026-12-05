import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { socketService } from '@/services/socket';
import { planningService } from '../services/planning.service';

export const PLANNING_RESOURCES_KEY = ['planning', 'resources'] as const;

const LIVE_EVENTS = [
  'worker.created', 'worker.updated', 'worker.status_changed',
  'machine.created', 'machine.updated',
  'skill.assigned', 'skill.revoked',
  'assignment.created', 'assignment.released', 'assignment.updated',
  'production-order.updated', 'shift.updated', 'dashboard.refresh',
];

export function useLivePlanningResources(shiftId?: number) {
  const queryClient = useQueryClient();

  const queryKey = shiftId ? ['planning', 'resources', shiftId] : PLANNING_RESOURCES_KEY;

  const query = useQuery({
    queryKey,
    queryFn: () => planningService.getResourceAvailability(shiftId),
    staleTime: 0, // planning data must never be trusted beyond the last live event
  });

  useEffect(() => {
    const socket = socketService.connect();
    const invalidate = () => queryClient.invalidateQueries({ queryKey: PLANNING_RESOURCES_KEY });

    LIVE_EVENTS.forEach(evt => socket.on(evt, invalidate));
    socket.on('reconnect', invalidate); // catch anything missed while disconnected

    return () => {
      LIVE_EVENTS.forEach(evt => socket.off(evt, invalidate));
      socket.off('reconnect', invalidate);
    };
  }, [queryClient]);

  return query;
}

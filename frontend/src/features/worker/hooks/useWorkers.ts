import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { socketService } from '@/services/socket';
import { workerService } from '../services/worker.service';

export function useWorkers() {
  const queryClient = useQueryClient();

  useEffect(() => {
    const socket = socketService.connect();
    const invalidate = () => {
      queryClient.invalidateQueries({ queryKey: ['workers'], refetchType: 'active' });
    };
    const events = ['worker.updated', 'attendance.in', 'attendance.out', 'attendance.updated', 'dashboard.refresh'];
    events.forEach((evt) => socket.on(evt, invalidate));
    return () => {
      events.forEach((evt) => socket.off(evt, invalidate));
    };
  }, [queryClient]);

  return useQuery({
    queryKey: ['workers'],
    queryFn: () => workerService.getWorkers(),
    staleTime: 0,
  });
}

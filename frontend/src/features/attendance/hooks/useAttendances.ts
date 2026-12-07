import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { attendanceService } from '../services/attendance.service';
import { socketService } from '@/services/socket';

export function useAttendances(params?: any) {
  return useQuery({
    queryKey: ['attendances', params],
    queryFn: () => attendanceService.getAttendances(params),
    refetchInterval: 10000, // Background refresh every 10s for live data
  });
}

export function useTodayAttendances() {
  const queryClient = useQueryClient();

  useEffect(() => {
    const socket = socketService.connect();
    const handleUpdate = () => {
      queryClient.invalidateQueries({ queryKey: ['attendances'] });
    };

    socket.on('attendance.in', handleUpdate);
    socket.on('attendance.out', handleUpdate);
    socket.on('attendance.updated', handleUpdate);
    socket.on('worker.updated', handleUpdate);
    socket.on('dashboard.refresh', handleUpdate);

    return () => {
      socket.off('attendance.in', handleUpdate);
      socket.off('attendance.out', handleUpdate);
      socket.off('attendance.updated', handleUpdate);
      socket.off('worker.updated', handleUpdate);
      socket.off('dashboard.refresh', handleUpdate);
    };
  }, [queryClient]);

  return useQuery({
    queryKey: ['attendances', 'today'],
    queryFn: () => attendanceService.getTodayAttendances(),
    refetchInterval: 10000,
  });
}

export function useWorkerAttendances(workerId?: string | number) {
  return useQuery({
    queryKey: ['attendances', 'worker', workerId],
    queryFn: () => attendanceService.getWorkerAttendances(workerId!),
    enabled: !!workerId,
    refetchInterval: 10000,
  });
}

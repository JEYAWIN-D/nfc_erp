import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { terminalService } from '../services/terminal.service';
import { socketService } from '@/services/socket';

export function useTerminals() {
  const queryClient = useQueryClient();

  useEffect(() => {
    const socket = socketService.connect();
    const handleUpdate = () => {
      queryClient.invalidateQueries({ queryKey: ['terminals'] });
    };

    socket.on('terminal.heartbeat', handleUpdate);
    socket.on('dashboard.refresh', handleUpdate);
    socket.on('machine.online', handleUpdate);
    socket.on('machine.offline', handleUpdate);

    return () => {
      socket.off('terminal.heartbeat', handleUpdate);
      socket.off('dashboard.refresh', handleUpdate);
      socket.off('machine.online', handleUpdate);
      socket.off('machine.offline', handleUpdate);
    };
  }, [queryClient]);

  return useQuery({
    queryKey: ['terminals'],
    queryFn: () => terminalService.getTerminals(),
    refetchInterval: 15000,
  });
}

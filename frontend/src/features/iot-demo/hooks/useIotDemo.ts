import { useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { socketService } from '@/services/socket';
import { useIotDemoStore } from '../store/iot-demo.store';
import { attendanceService } from '@/features/attendance/services/attendance.service';
import type { DemoActivityLog } from '../types/iot-demo.types';

import { useSearchParams } from 'react-router-dom';

export function useIotDemo() {
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const urlOrderId = searchParams.get('orderId');
  const { strategy, selectedOrderId, setSelectedOrderId, addLog, setLogs } = useIotDemoStore();

  useEffect(() => {
    if (urlOrderId) {
      const parsedId = Number(urlOrderId);
      if (!isNaN(parsedId) && parsedId !== selectedOrderId) {
        setSelectedOrderId(parsedId);
      }
    }
  }, [urlOrderId]);

  // 1. Order Workflow Context Query (auto-syncs every 3s + on WebSocket events)
  const contextQuery = useQuery({
    queryKey: ['iot-demo-context', selectedOrderId],
    queryFn: () => strategy.getContext(selectedOrderId ?? undefined),
    staleTime: 0,
    refetchOnMount: true,
    refetchOnWindowFocus: true,
    refetchInterval: 3000,
  });

  // Automatically select active/newly created order if none selected or stale ID
  useEffect(() => {
    if (contextQuery.data?.selectedOrder?.id) {
      const activeId = contextQuery.data.selectedOrder.id;
      if (!selectedOrderId || selectedOrderId !== activeId) {
        setSelectedOrderId(activeId);
      }
    } else if (Array.isArray(contextQuery.data?.orders) && contextQuery.data.orders.length > 0) {
      const targetOrder = contextQuery.data.orders.find((o: any) => 
        o.status === 'READY_FOR_PRODUCTION' || o.status === 'RUNNING' || o.status === 'IN_PROGRESS' || o.status === 'PLANNED' || o.status === 'DRAFT'
      ) || contextQuery.data.orders[0];
      if (targetOrder && targetOrder.id !== selectedOrderId) {
        setSelectedOrderId(targetOrder.id);
      }
    }
  }, [contextQuery.data, selectedOrderId, setSelectedOrderId]);

  // 2. Attendance Query
  const attendancesQuery = useQuery({
    queryKey: ['attendances'],
    queryFn: attendanceService.getTodayAttendances,
    staleTime: 0,
    refetchInterval: 3000,
    refetchOnWindowFocus: true,
  });

  // 3. Activity Logs Query
  const logsQuery = useQuery({
    queryKey: ['iot-demo-logs'],
    queryFn: () => strategy.getLogs(),
    staleTime: 0,
    refetchInterval: 3000,
  });

  useEffect(() => {
    if (logsQuery.data) {
      setLogs(logsQuery.data);
    }
  }, [logsQuery.data, setLogs]);

  // Real-time WebSocket Listeners
  useEffect(() => {
    const socket = socketService.connect();

    const invalidateAll = () => {
      queryClient.invalidateQueries({ queryKey: ['iot-demo-context'] });
      queryClient.invalidateQueries({ queryKey: ['attendances'] });
      queryClient.invalidateQueries({ queryKey: ['iot-demo-logs'] });
      queryClient.invalidateQueries({ queryKey: ['machines'] });
      queryClient.invalidateQueries({ queryKey: ['bundles'] });
      queryClient.invalidateQueries({ queryKey: ['workers'] });
      queryClient.invalidateQueries({ queryKey: ['planning'] });
      queryClient.refetchQueries({ queryKey: ['iot-demo-context'] });
      queryClient.refetchQueries({ queryKey: ['attendances'] });
    };

    socket.on('attendance.updated', invalidateAll);
    socket.on('attendance.in', invalidateAll);
    socket.on('attendance.out', invalidateAll);
    socket.on('machine.updated', invalidateAll);
    socket.on('bundle.updated', invalidateAll);
    socket.on('bundle.started', invalidateAll);
    socket.on('bundle.completed', invalidateAll);
    socket.on('iot.bundle.scanned', invalidateAll);
    socket.on('dashboard.refresh', invalidateAll);

    const handleLog = (entry: DemoActivityLog) => {
      addLog(entry);
    };
    socket.on('iot.demo.log', handleLog);

    return () => {
      socket.off('attendance.updated', invalidateAll);
      socket.off('attendance.in', invalidateAll);
      socket.off('attendance.out', invalidateAll);
      socket.off('machine.updated', invalidateAll);
      socket.off('bundle.updated', invalidateAll);
      socket.off('bundle.started', invalidateAll);
      socket.off('bundle.completed', invalidateAll);
      socket.off('iot.bundle.scanned', invalidateAll);
      socket.off('dashboard.refresh', invalidateAll);
      socket.off('iot.demo.log', handleLog);
    };
  }, [queryClient, addLog]);

  // Synchronize all dependent modules across the ERP
  const invalidateAllModules = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['iot-demo-context'] }),
      queryClient.invalidateQueries({ queryKey: ['attendances'] }),
      queryClient.invalidateQueries({ queryKey: ['iot-demo-logs'] }),
      queryClient.invalidateQueries({ queryKey: ['machines'] }),
      queryClient.invalidateQueries({ queryKey: ['workers'] }),
      queryClient.invalidateQueries({ queryKey: ['bundles'] }),
      queryClient.invalidateQueries({ queryKey: ['assignments'] }),
      queryClient.invalidateQueries({ queryKey: ['production-orders'] }),
      queryClient.invalidateQueries({ queryKey: ['planning'] }),
      queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
      queryClient.invalidateQueries({ queryKey: ['dashboardOverview'] }),
      queryClient.invalidateQueries({ queryKey: ['tags'] }),
      queryClient.invalidateQueries({ queryKey: ['stage-logs'] }),
      queryClient.invalidateQueries({ queryKey: ['qc-checks'] }),
      queryClient.invalidateQueries({ queryKey: ['qc'] }),
    ]);
    await Promise.all([
      queryClient.refetchQueries({ queryKey: ['iot-demo-context'] }),
      queryClient.refetchQueries({ queryKey: ['attendances'] }),
      queryClient.refetchQueries({ queryKey: ['iot-demo-logs'] }),
    ]);
    import('@/features/machine/store/machine.store').then(m => {
      m.useMachineStore.getState().triggerRefresh();
    });
  };

  // Mutations
  const toggleWorkerMutation = useMutation({
    mutationFn: (workerId: number) => strategy.toggleWorker(workerId),
    onSuccess: () => {
      invalidateAllModules();
    },
  });

  const toggleMachineMutation = useMutation({
    mutationFn: ({ machineId, targetStatus }: { machineId: number; targetStatus?: string }) =>
      strategy.toggleMachine(machineId, targetStatus),
    onSuccess: () => {
      invalidateAllModules();
    },
  });

  const advanceBundleMutation = useMutation({
    mutationFn: (payload: { bundleId: number; workerId?: number } | number) => {
      const bundleId = typeof payload === 'number' ? payload : payload.bundleId;
      const workerId = typeof payload === 'number' ? undefined : payload.workerId;
      return strategy.advanceBundle(bundleId, workerId);
    },
    onSuccess: () => {
      invalidateAllModules();
    },
  });

  const resetDemoMutation = useMutation({
    mutationFn: (productionOrderId?: number) => strategy.resetDemo(productionOrderId),
    onSuccess: () => {
      invalidateAllModules();
      useIotDemoStore.getState().clearLogs();
    },
  });

  const context = contextQuery.data || {
    orders: [],
    selectedOrder: null,
    tasks: [],
    operations: [],
    bundles: [],
  };

  const contextAttendances = context.attendances || [];
  const rawAttendances = (attendancesQuery.data as any)?.data?.data || (attendancesQuery.data as any)?.data || (Array.isArray(attendancesQuery.data) ? attendancesQuery.data : []);
  const combinedAttendances = [...contextAttendances, ...rawAttendances];

  return {
    context,
    orders: context.orders || [],
    selectedOrder: context.selectedOrder || null,
    tasks: context.tasks || [],
    operations: context.operations || [],
    bundles: context.bundles || [],
    attendances: combinedAttendances,
    workerTimingStats: context.workerTimingStats || {},
    isLoading: contextQuery.isLoading,
    toggleWorker: toggleWorkerMutation.mutate,
    isTogglingWorker: toggleWorkerMutation.isPending,
    toggleMachine: toggleMachineMutation.mutate,
    isTogglingMachine: toggleMachineMutation.isPending,
    advanceBundle: advanceBundleMutation.mutate,
    isAdvancingBundle: advanceBundleMutation.isPending,
    resetDemo: resetDemoMutation.mutate,
    isResettingDemo: resetDemoMutation.isPending,
  };
}

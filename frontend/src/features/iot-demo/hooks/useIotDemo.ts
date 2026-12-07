import { useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { socketService } from '@/services/socket';
import { useIotDemoStore } from '../store/iot-demo.store';
import { attendanceService } from '@/features/attendance/services/attendance.service';
import type { DemoActivityLog, VerifyBundleQCPayload } from '../types/iot-demo.types';
import { iotDemoApiService } from '../services/iot-demo.service';
import type { SetOperatorLeavePayload, SwapOperatorPayload } from '../types/iot-demo.types';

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

  // Patch or insert a bundle immediately across all cached iot-demo-context entries (< 5ms UI sync)
  const patchBundleInCache = (updatedBundle: any) => {
    if (!updatedBundle || !updatedBundle.id) return;
    queryClient.setQueriesData({ queryKey: ['iot-demo-context'] }, (old: any) => {
      if (!old || !Array.isArray(old.bundles)) return old;
      if (
        updatedBundle.productionOrderId &&
        old.selectedOrder?.id &&
        Number(updatedBundle.productionOrderId) !== Number(old.selectedOrder.id)
      ) {
        return old;
      }

      const idx = old.bundles.findIndex((b: any) => Number(b.id) === Number(updatedBundle.id));
      let nextBundles: any[];

      if (idx === -1) {
        nextBundles = [...old.bundles, updatedBundle];
      } else {
        const prevBundle = old.bundles[idx];
        const mergedBundle = {
          ...prevBundle,
          ...updatedBundle,
          stageLogs: Array.isArray(updatedBundle.stageLogs) ? updatedBundle.stageLogs : prevBundle.stageLogs,
          qcInspectionSessions: Array.isArray(updatedBundle.qcInspectionSessions)
            ? updatedBundle.qcInspectionSessions
            : prevBundle.qcInspectionSessions,
        };
        nextBundles = [...old.bundles];
        nextBundles[idx] = mergedBundle;
      }

      const totalCompleted = nextBundles.reduce(
        (sum: number, b: any) => sum + (b.completedQuantity || 0),
        0
      );

      return {
        ...old,
        bundles: nextBundles,
        selectedOrder: old.selectedOrder
          ? { ...old.selectedOrder, completedQuantity: totalCompleted }
          : old.selectedOrder,
      };
    });
  };

  // Real-time WebSocket Listeners (instant cache patch + 16ms coalesced background refetch)
  useEffect(() => {
    const socket = socketService.connect();
    let flushTimer: ReturnType<typeof setTimeout> | null = null;

    const scheduleInvalidate = () => {
      if (flushTimer !== null) return;
      flushTimer = setTimeout(() => {
        flushTimer = null;
        queryClient.invalidateQueries({ queryKey: ['iot-demo-context'], refetchType: 'active' });
        queryClient.invalidateQueries({ queryKey: ['attendances'], refetchType: 'active' });
        queryClient.invalidateQueries({ queryKey: ['iot-demo-logs'], refetchType: 'active' });
      }, 16);
    };

    const handleBundlePayload = (payload: any) => {
      if (payload && payload.id) {
        patchBundleInCache(payload);
      }
      scheduleInvalidate();
    };

    const handleGenericSync = () => {
      scheduleInvalidate();
    };

    const bundleEvents = ['bundle.created', 'bundle.updated', 'bundle.started', 'bundle.completed', 'qc.completed', 'qc.updated'];
    const genericEvents = [
      'attendance.updated',
      'attendance.in',
      'attendance.out',
      'machine.updated',
      'iot.bundle.scanned',
      'production-order.updated',
      'dashboard.refresh',
      'reconnect',
    ];

    bundleEvents.forEach((evt) => socket.on(evt, handleBundlePayload));
    genericEvents.forEach((evt) => socket.on(evt, handleGenericSync));

    const handleLog = (entry: DemoActivityLog) => {
      addLog(entry);
    };
    socket.on('iot.demo.log', handleLog);

    return () => {
      if (flushTimer !== null) clearTimeout(flushTimer);
      bundleEvents.forEach((evt) => socket.off(evt, handleBundlePayload));
      genericEvents.forEach((evt) => socket.off(evt, handleGenericSync));
      socket.off('iot.demo.log', handleLog);
    };
  }, [queryClient, addLog]);

  // Synchronize all dependent modules across the ERP (non-blocking for instant UI feedback)
  const invalidateAllModules = () => {
    const keys = [
      'iot-demo-context',
      'attendances',
      'iot-demo-logs',
      'machines',
      'workers',
      'bundles',
      'assignments',
      'production-orders',
      'order-traceability',
      'planning',
      'dashboard',
      'dashboardOverview',
      'tags',
      'stage-logs',
      'qc-checks',
      'qc',
      'qc-staff',
      'shifts',
      'shift-monitoring',
      'reports',
    ];
    Promise.all(
      keys.map((k) => queryClient.invalidateQueries({ queryKey: [k], refetchType: 'active' }))
    ).catch(() => {});
    import('@/features/machine/store/machine.store').then((m) => {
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
    onMutate: async ({ machineId, targetStatus }) => {
      await queryClient.cancelQueries({ queryKey: ['iot-demo-context'] });
      const previous = queryClient.getQueriesData({ queryKey: ['iot-demo-context'] });
      const nextStatus = targetStatus === 'running' ? 'ACTIVE' : 'INACTIVE';
      queryClient.setQueriesData({ queryKey: ['iot-demo-context'] }, (old: any) => {
        if (!old || !Array.isArray(old.tasks)) return old;
        return {
          ...old,
          tasks: old.tasks.map((t: any) =>
            t.machine && Number(t.machine.id) === Number(machineId)
              ? { ...t, machine: { ...t.machine, status: nextStatus } }
              : t
          ),
        };
      });
      return { previous };
    },
    onError: (_err, _vars, ctx: any) => {
      if (ctx?.previous) {
        ctx.previous.forEach(([key, data]: [any, any]) => queryClient.setQueryData(key, data));
      }
    },
    onSuccess: () => {
      invalidateAllModules();
    },
  });

  const advanceBundleMutation = useMutation({
    mutationFn: (payload: { bundleId: number; workerId?: number; qcStaffId?: number; verifyDirect?: boolean } | number) => {
      const bundleId = typeof payload === 'number' ? payload : payload.bundleId;
      const workerId = typeof payload === 'number' ? undefined : payload.workerId;
      const qcStaffId = typeof payload === 'number' ? undefined : payload.qcStaffId;
      const verifyDirect = typeof payload === 'number' ? undefined : payload.verifyDirect;
      return strategy.advanceBundle(bundleId, workerId, qcStaffId, verifyDirect);
    },
    onMutate: async (payload) => {
      const bundleId = typeof payload === 'number' ? payload : payload.bundleId;
      const qcStaffId = typeof payload === 'number' ? undefined : payload.qcStaffId;
      const verifyDirect = typeof payload === 'number' ? undefined : payload.verifyDirect;

      await queryClient.cancelQueries({ queryKey: ['iot-demo-context'] });
      const previous = queryClient.getQueriesData({ queryKey: ['iot-demo-context'] });

      queryClient.setQueriesData({ queryKey: ['iot-demo-context'] }, (old: any) => {
        if (!old || !Array.isArray(old.bundles)) return old;
        const target = old.bundles.find((b: any) => Number(b.id) === Number(bundleId));
        if (!target) return old;

        const ops = Array.isArray(old.operations) ? old.operations : [];
        const currentOpIdx = target.currentOperationId
          ? ops.findIndex((o: any) => Number(o.id) === Number(target.currentOperationId))
          : 0;
        const currentOp = ops[currentOpIdx] || target.currentOperation;
        const isAtFinalStep =
          (currentOpIdx !== -1 && currentOpIdx >= ops.length - 1) ||
          Boolean(currentOp?.operationName?.toLowerCase().includes('qc')) ||
          Boolean(currentOp?.operationCode?.toLowerCase().includes('qc'));

        if (!isAtFinalStep && !qcStaffId) {
          return old;
        }

        const matchedQcAlloc = (old.qcAllocations || []).find(
          (a: any) => !qcStaffId || Number(a.qcStaffId) === Number(qcStaffId)
        );
        const qcStaff = matchedQcAlloc?.qcStaff || null;
        const nowIso = new Date().toISOString();

        let nextBundle = { ...target };
        if (verifyDirect || target.status === 'IN_PROGRESS') {
          nextBundle = {
            ...target,
            status: 'COMPLETED',
            qcStatus: 'PASSED',
            completedQuantity: target.quantity,
            currentWorkerId: null,
            currentWorker: null,
            closedAt: nowIso,
            qcInspectionSessions: [
              {
                id: `opt-${Date.now()}`,
                qcStaffId: qcStaff?.id || qcStaffId || 0,
                qcStaff,
                status: 'COMPLETED',
                overallResult: 'PASS',
                firstTapTime: nowIso,
                secondTapTime: nowIso,
              },
              ...(Array.isArray(target.qcInspectionSessions) ? target.qcInspectionSessions : []).filter(
                (s: any) => s.status !== 'ACTIVE'
              ),
            ],
          };
        } else if (target.status === 'WAITING' || target.status === 'CREATED') {
          nextBundle = {
            ...target,
            status: 'IN_PROGRESS',
            qcStatus: 'QC_IN_PROGRESS',
            qcInspectionSessions: [
              {
                id: `opt-${Date.now()}`,
                qcStaffId: qcStaff?.id || qcStaffId || 0,
                qcStaff,
                status: 'ACTIVE',
                firstTapTime: nowIso,
              },
              ...(Array.isArray(target.qcInspectionSessions) ? target.qcInspectionSessions : []),
            ],
          };
        }

        const nextBundles = old.bundles.map((b: any) => (Number(b.id) === Number(bundleId) ? nextBundle : b));
        return { ...old, bundles: nextBundles };
      });

      return { previous };
    },
    onError: (_err, _vars, ctx: any) => {
      if (ctx?.previous) {
        ctx.previous.forEach(([key, data]: [any, any]) => queryClient.setQueryData(key, data));
      }
    },
    onSuccess: (data: any) => {
      if (data?.updatedBundle) {
        patchBundleInCache(data.updatedBundle);
      }
      invalidateAllModules();
    },
  });

  const verifyBundleQCMutation = useMutation({
    mutationFn: (payload: VerifyBundleQCPayload) =>
      strategy.verifyBundleQC ? strategy.verifyBundleQC(payload) : iotDemoApiService.verifyBundleQC(payload),
    onSuccess: (data: any) => {
      if (data?.updatedBundle) {
        patchBundleInCache(data.updatedBundle);
      }
      if (data?.reworkBundle) {
        patchBundleInCache(data.reworkBundle);
      }
      invalidateAllModules();
    },
  });

  const resetDemoMutation = useMutation({
    mutationFn: (productionOrderId?: number) => strategy.resetDemo(productionOrderId),
    onSuccess: () => {
      useIotDemoStore.getState().clearLogs();
      invalidateAllModules();
    },
  });

  const setOperatorLeaveMutation = useMutation({
    mutationFn: (payload: SetOperatorLeavePayload) => iotDemoApiService.setOperatorLeave(payload),
    onSuccess: () => {
      invalidateAllModules();
    },
  });

  const swapOperatorMutation = useMutation({
    mutationFn: (payload: SwapOperatorPayload) => iotDemoApiService.swapOperator(payload),
    onSuccess: () => {
      invalidateAllModules();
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

  const pendingAdvanceBundleId = advanceBundleMutation.isPending
    ? (typeof advanceBundleMutation.variables === 'number'
        ? advanceBundleMutation.variables
        : advanceBundleMutation.variables?.bundleId ?? null)
    : null;
  const pendingVerifyBundleId = verifyBundleQCMutation.isPending
    ? (verifyBundleQCMutation.variables?.bundleId ?? null)
    : null;
  const pendingBundleId = pendingAdvanceBundleId ?? pendingVerifyBundleId;

  return {
    context,
    orders: context.orders || [],
    selectedOrder: context.selectedOrder || null,
    tasks: context.tasks || [],
    qcAllocations: context.qcAllocations || [],
    availableOperators: (context as any).availableOperators || [],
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
    verifyBundleQC: verifyBundleQCMutation.mutate,
    isVerifyingQC: verifyBundleQCMutation.isPending,
    pendingBundleId,
    setOperatorLeave: setOperatorLeaveMutation.mutate,
    setOperatorLeaveAsync: setOperatorLeaveMutation.mutateAsync,
    isSettingOperatorLeave: setOperatorLeaveMutation.isPending,
    swapOperator: swapOperatorMutation.mutate,
    swapOperatorAsync: swapOperatorMutation.mutateAsync,
    isSwappingOperator: swapOperatorMutation.isPending,
    resetDemo: resetDemoMutation.mutate,
    isResettingDemo: resetDemoMutation.isPending,
  };
}

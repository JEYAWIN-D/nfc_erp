import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { socketService } from '@/services/socket';
import { useMachineStore } from '@/features/machine/store/machine.store';

/**
 * useGlobalDataSync:
 * Centralized real-time WebSocket and Query Synchronization engine.
 * Ensures that changes made in Planning, Production Execution, or Live Factory
 * are immediately and automatically synchronized across all dependent modules
 * (Machines, Workers, Shifts, Assignments, Attendance, Bundles, Tag & QC Workflow, Reports).
 */
export function useGlobalDataSync() {
  const queryClient = useQueryClient();

  useEffect(() => {
    const socket = socketService.connect();

    const refreshFactoryAndMachines = () => {
      try {
        useMachineStore.getState().triggerRefresh();
      } catch {}
    };

    // Coalesce multi-event bursts within a single frame (~16ms) so back-to-back
    // backend publishes do not cancel each other's active React Query refetches.
    const pendingKeys = new Set<string>();
    let pendingFullRefresh = false;
    let flushTimer: ReturnType<typeof setTimeout> | null = null;

    const flushSync = () => {
      flushTimer = null;
      if (pendingFullRefresh) {
        pendingFullRefresh = false;
        pendingKeys.clear();
        queryClient.invalidateQueries({ refetchType: 'active' });
        refreshFactoryAndMachines();
        return;
      }

      if (pendingKeys.size === 0) return;
      const keysToSync = Array.from(pendingKeys);
      pendingKeys.clear();
      keysToSync.forEach((k) => {
        queryClient.invalidateQueries({ queryKey: [k], refetchType: 'active' });
      });
      refreshFactoryAndMachines();
    };

    const scheduleFlush = () => {
      if (flushTimer !== null) return;
      flushTimer = setTimeout(flushSync, 16);
    };

    const syncKeys = (keys: string[]) => {
      keys.forEach((k) => pendingKeys.add(k));
      scheduleFlush();
    };

    const handleAttendanceChange = () => {
      syncKeys([
        'attendances',
        'worker-attendances',
        'workers',
        'machines',
        'planning',
        'production-orders',
        'dashboard',
        'dashboardOverview',
        'order-traceability',
        'iot-demo-context',
        'iot-demo-logs',
        'shifts',
        'shift-monitoring',
        'reports',
      ]);
    };

    const handleMachineChange = () => {
      syncKeys([
        'machines',
        'assignments',
        'planning',
        'workers',
        'production-orders',
        'dashboard',
        'dashboardOverview',
        'order-traceability',
        'iot-demo-context',
        'iot-demo-logs',
        'shifts',
        'shift-monitoring',
        'reports',
      ]);
    };

    const handleAssignmentChange = () => {
      syncKeys([
        'assignments',
        'machines',
        'workers',
        'planning',
        'production-orders',
        'bundles',
        'attendances',
        'dashboard',
        'dashboardOverview',
        'order-traceability',
        'iot-demo-context',
        'iot-demo-logs',
        'shifts',
        'shift-monitoring',
        'reports',
      ]);
    };

    const handleBundleChange = () => {
      syncKeys([
        'bundles',
        'planning',
        'production-orders',
        'workers',
        'machines',
        'attendances',
        'dashboard',
        'dashboardOverview',
        'tags',
        'stage-logs',
        'qc-checks',
        'qc',
        'qcs',
        'qc-staff',
        'order-traceability',
        'iot-demo-context',
        'iot-demo-logs',
        'shifts',
        'shift-monitoring',
        'reports',
      ]);
    };

    const handleOrderChange = () => {
      syncKeys([
        'production-orders',
        'order-traceability',
        'planning',
        'bundles',
        'workers',
        'machines',
        'assignments',
        'attendances',
        'dashboard',
        'dashboardOverview',
        'iot-demo-context',
        'iot-demo-logs',
        'shifts',
        'shift-monitoring',
        'reports',
      ]);
    };

    const handleShiftChange = () => {
      syncKeys([
        'shifts',
        'shift-monitoring',
        'planning',
        'production-orders',
        'machines',
        'assignments',
        'dashboard',
        'dashboardOverview',
        'iot-demo-context',
        'reports',
      ]);
    };

    const handleQCStaffChange = () => {
      syncKeys([
        'qc-staff',
        'qc',
        'planning',
        'order-traceability',
        'dashboard',
        'dashboardOverview',
        'reports',
      ]);
    };

    const handleMasterDataChange = () => {
      syncKeys([
        'departments',
        'operations',
        'machineTypes',
        'terminals',
        'terminalKPIs',
        'tags',
        'skills',
        'planning',
        'machines',
        'workers',
        'bundles',
        'dashboard',
        'dashboardOverview',
        'iot-demo-context',
      ]);
    };

    const handleIotLogChange = () => {
      syncKeys(['iot-demo-logs', 'iot-demo-context']);
    };

    const handleFullRefresh = () => {
      pendingFullRefresh = true;
      scheduleFlush();
    };

    const eventHandlers: Array<[string, () => void]> = [
      ['attendance.updated', handleAttendanceChange],
      ['attendance.in', handleAttendanceChange],
      ['attendance.out', handleAttendanceChange],
      ['iot.operator.verified', handleAttendanceChange],
      ['iot.operator.logged_out', handleAttendanceChange],

      ['machine.updated', handleMachineChange],
      ['machine.running', handleMachineChange],
      ['machine.idle', handleMachineChange],
      ['machine.online', handleMachineChange],
      ['machine.offline', handleMachineChange],
      ['machine.created', handleMachineChange],
      ['machine.status_changed', handleMachineChange],

      ['assignment.created', handleAssignmentChange],
      ['assignment.updated', handleAssignmentChange],
      ['assignment.released', handleAssignmentChange],
      ['task.updated', handleAssignmentChange],

      ['bundle.updated', handleBundleChange],
      ['bundle.created', handleBundleChange],
      ['bundle.started', handleBundleChange],
      ['bundle.completed', handleBundleChange],
      ['bundle.transferred', handleBundleChange],
      ['iot.bundle.scanned', handleBundleChange],

      ['qc.completed', handleBundleChange],
      ['qc.failed', handleBundleChange],
      ['qc.updated', handleBundleChange],
      ['qc.bundle_opened_inspection', handleBundleChange],
      ['qc.session_started', handleBundleChange],
      ['qc.session_closed', handleBundleChange],
      ['qc.session.started', handleBundleChange],
      ['qc.session.completed', handleBundleChange],
      ['qc.session.updated', handleBundleChange],
      ['qc.session.supervisor_closed', handleBundleChange],
      ['qc.defect.detected', handleBundleChange],
      ['qc.defect.updated', handleBundleChange],
      ['qc.allocation.created', handleBundleChange],
      ['qc.allocation.updated', handleBundleChange],
      ['qc.allocation.swapped', handleBundleChange],
      ['qc.allocation.transferred', handleBundleChange],
      ['qc.allocation.deactivated', handleBundleChange],

      ['worker.created', handleAttendanceChange],
      ['worker.updated', handleAttendanceChange],
      ['worker.status_changed', handleAttendanceChange],

      ['production-order.created', handleOrderChange],
      ['production-order.updated', handleOrderChange],
      ['production-order.deleted', handleOrderChange],
      ['order.created', handleOrderChange],
      ['order.updated', handleOrderChange],
      ['order.deleted', handleOrderChange],

      ['shift.updated', handleShiftChange],
      ['qc-staff.updated', handleQCStaffChange],

      ['department.updated', handleMasterDataChange],
      ['operation.updated', handleMasterDataChange],
      ['machine-type.updated', handleMasterDataChange],
      ['terminal.updated', handleMasterDataChange],
      ['terminal.heartbeat', handleMasterDataChange],
      ['tag.updated', handleMasterDataChange],
      ['skill.assigned', handleMasterDataChange],
      ['skill.revoked', handleMasterDataChange],

      ['iot.demo.log', handleIotLogChange],

      ['dashboard.refresh', handleFullRefresh],
      ['dashboard.overview.updated', handleFullRefresh],
      ['dashboard.livefloor.updated', handleFullRefresh],
    ];

    eventHandlers.forEach(([evt, handler]) => socketService.on(evt, handler));
    socket.on('reconnect', handleFullRefresh);

    return () => {
      if (flushTimer !== null) clearTimeout(flushTimer);
      eventHandlers.forEach(([evt, handler]) => socketService.off(evt, handler));
      socket.off('reconnect', handleFullRefresh);
    };
  }, [queryClient]);
}

export function GlobalDataSync() {
  useGlobalDataSync();
  return null;
}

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

    const handleAttendanceChange = () => {
      queryClient.invalidateQueries({ queryKey: ['attendances'] });
      queryClient.invalidateQueries({ queryKey: ['worker-attendances'] });
      queryClient.invalidateQueries({ queryKey: ['workers'] });
      queryClient.invalidateQueries({ queryKey: ['machines'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['dashboardOverview'] });
      queryClient.invalidateQueries({ queryKey: ['order-traceability'] });
      queryClient.invalidateQueries({ queryKey: ['iot-demo-context'] });
      refreshFactoryAndMachines();
    };

    const handleMachineChange = () => {
      queryClient.invalidateQueries({ queryKey: ['machines'] });
      queryClient.invalidateQueries({ queryKey: ['planning'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['dashboardOverview'] });
      queryClient.invalidateQueries({ queryKey: ['order-traceability'] });
      queryClient.invalidateQueries({ queryKey: ['iot-demo-context'] });
      refreshFactoryAndMachines();
    };

    const handleAssignmentChange = () => {
      queryClient.invalidateQueries({ queryKey: ['assignments'] });
      queryClient.invalidateQueries({ queryKey: ['machines'] });
      queryClient.invalidateQueries({ queryKey: ['workers'] });
      queryClient.invalidateQueries({ queryKey: ['planning'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['dashboardOverview'] });
      queryClient.invalidateQueries({ queryKey: ['order-traceability'] });
      queryClient.invalidateQueries({ queryKey: ['iot-demo-context'] });
      refreshFactoryAndMachines();
    };

    const handleBundleChange = () => {
      queryClient.invalidateQueries({ queryKey: ['bundles'] });
      queryClient.invalidateQueries({ queryKey: ['planning'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['dashboardOverview'] });
      queryClient.invalidateQueries({ queryKey: ['tags'] });
      queryClient.invalidateQueries({ queryKey: ['stage-logs'] });
      queryClient.invalidateQueries({ queryKey: ['qc-checks'] });
      queryClient.invalidateQueries({ queryKey: ['qc'] });
      queryClient.invalidateQueries({ queryKey: ['qcs'] });
      queryClient.invalidateQueries({ queryKey: ['order-traceability'] });
      queryClient.invalidateQueries({ queryKey: ['iot-demo-context'] });
      refreshFactoryAndMachines();
    };

    const handleOrderChange = () => {
      queryClient.invalidateQueries({ queryKey: ['production-orders'] });
      queryClient.invalidateQueries({ queryKey: ['planning'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['dashboardOverview'] });
      queryClient.invalidateQueries({ queryKey: ['order-traceability'] });
      queryClient.invalidateQueries({ queryKey: ['iot-demo-context'] });
      refreshFactoryAndMachines();
    };

    const handleFullRefresh = () => {
      queryClient.invalidateQueries();
      refreshFactoryAndMachines();
    };

    // Register event listeners
    socketService.on('attendance.updated', handleAttendanceChange);
    socketService.on('attendance.in', handleAttendanceChange);
    socketService.on('attendance.out', handleAttendanceChange);
    socketService.on('iot.operator.verified', handleAttendanceChange);
    socketService.on('iot.operator.logged_out', handleAttendanceChange);

    socketService.on('machine.updated', handleMachineChange);
    socketService.on('machine.running', handleMachineChange);
    socketService.on('machine.idle', handleMachineChange);
    socketService.on('machine.online', handleMachineChange);
    socketService.on('machine.offline', handleMachineChange);
    socketService.on('machine.created', handleMachineChange);

    socketService.on('assignment.created', handleAssignmentChange);
    socketService.on('assignment.updated', handleAssignmentChange);
    socketService.on('assignment.released', handleAssignmentChange);

    socketService.on('bundle.updated', handleBundleChange);
    socketService.on('bundle.created', handleBundleChange);
    socketService.on('bundle.started', handleBundleChange);
    socketService.on('bundle.completed', handleBundleChange);
    socketService.on('bundle.transferred', handleBundleChange);
    socketService.on('iot.bundle.scanned', handleBundleChange);

    socketService.on('qc.completed', handleBundleChange);
    socketService.on('qc.failed', handleBundleChange);
    socketService.on('qc.updated', handleBundleChange);
    socketService.on('qc.bundle_opened_inspection', handleBundleChange);
    socketService.on('qc.session_started', handleBundleChange);
    socketService.on('qc.session_closed', handleBundleChange);
    socketService.on('qc.session.started', handleBundleChange);
    socketService.on('qc.session.completed', handleBundleChange);
    socketService.on('qc.session.updated', handleBundleChange);
    socketService.on('qc.defect.detected', handleBundleChange);
    socketService.on('qc.defect.updated', handleBundleChange);
    socketService.on('qc.allocation.created', handleBundleChange);
    socketService.on('qc.allocation.updated', handleBundleChange);

    socketService.on('worker.created', handleAttendanceChange);
    socketService.on('worker.updated', handleAttendanceChange);
    socketService.on('worker.status_changed', handleAttendanceChange);

    socketService.on('production-order.updated', handleOrderChange);
    socketService.on('order.updated', handleOrderChange);

    socketService.on('dashboard.refresh', handleFullRefresh);
    socketService.on('dashboard.overview.updated', handleFullRefresh);
    socketService.on('dashboard.livefloor.updated', handleFullRefresh);

    return () => {
      socketService.off('attendance.updated', handleAttendanceChange);
      socketService.off('attendance.in', handleAttendanceChange);
      socketService.off('attendance.out', handleAttendanceChange);
      socketService.off('iot.operator.verified', handleAttendanceChange);
      socketService.off('iot.operator.logged_out', handleAttendanceChange);

      socketService.off('machine.updated', handleMachineChange);
      socketService.off('machine.running', handleMachineChange);
      socketService.off('machine.idle', handleMachineChange);
      socketService.off('machine.online', handleMachineChange);
      socketService.off('machine.offline', handleMachineChange);
      socketService.off('machine.created', handleMachineChange);

      socketService.off('assignment.created', handleAssignmentChange);
      socketService.off('assignment.updated', handleAssignmentChange);
      socketService.off('assignment.released', handleAssignmentChange);

      socketService.off('bundle.updated', handleBundleChange);
      socketService.off('bundle.created', handleBundleChange);
      socketService.off('bundle.started', handleBundleChange);
      socketService.off('bundle.completed', handleBundleChange);
      socketService.off('bundle.transferred', handleBundleChange);
      socketService.off('iot.bundle.scanned', handleBundleChange);

      socketService.off('qc.completed', handleBundleChange);
      socketService.off('qc.failed', handleBundleChange);
      socketService.off('qc.updated', handleBundleChange);
      socketService.off('qc.bundle_opened_inspection', handleBundleChange);
      socketService.off('qc.session_started', handleBundleChange);
      socketService.off('qc.session_closed', handleBundleChange);
      socketService.off('qc.session.started', handleBundleChange);
      socketService.off('qc.session.completed', handleBundleChange);
      socketService.off('qc.session.updated', handleBundleChange);
      socketService.off('qc.defect.detected', handleBundleChange);
      socketService.off('qc.defect.updated', handleBundleChange);
      socketService.off('qc.allocation.created', handleBundleChange);
      socketService.off('qc.allocation.updated', handleBundleChange);

      socketService.off('worker.created', handleAttendanceChange);
      socketService.off('worker.updated', handleAttendanceChange);
      socketService.off('worker.status_changed', handleAttendanceChange);

      socketService.off('production-order.updated', handleOrderChange);
      socketService.off('order.updated', handleOrderChange);

      socketService.off('dashboard.refresh', handleFullRefresh);
      socketService.off('dashboard.overview.updated', handleFullRefresh);
      socketService.off('dashboard.livefloor.updated', handleFullRefresh);
    };
  }, [queryClient]);
}

export function GlobalDataSync() {
  useGlobalDataSync();
  return null;
}

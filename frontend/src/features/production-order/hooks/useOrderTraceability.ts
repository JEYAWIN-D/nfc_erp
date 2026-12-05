import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { productionOrderService } from '../services/productionOrder.service';
import type { OrderTraceabilityData, OrderTraceabilityFilters } from '../services/productionOrder.service';

export const TRACEABILITY_QUERY_KEY = 'order-traceability';

export function useOrderTraceability(orderId: string | number | undefined, filters?: OrderTraceabilityFilters) {
  const queryClient = useQueryClient();

  const query = useQuery<OrderTraceabilityData>({
    queryKey: [TRACEABILITY_QUERY_KEY, String(orderId), filters],
    queryFn: () => productionOrderService.getOrderTraceability(orderId!, filters),
    enabled: Boolean(orderId),
    staleTime: 0,
    refetchInterval: 10000 // auto-poll fallback alongside WebSockets
  });

  const startQCSessionMutation = useMutation({
    mutationFn: (payload: { bundleId: number; qcStaffId?: number; nfcCardId?: string; readerId?: string }) =>
      productionOrderService.startQCSession(orderId!, payload),
    onSuccess: () => Promise.all([
      queryClient.invalidateQueries({ queryKey: [TRACEABILITY_QUERY_KEY, String(orderId)], refetchType: 'active' }),
      queryClient.invalidateQueries({ queryKey: ['bundles'], refetchType: 'active' }),
      queryClient.invalidateQueries({ queryKey: ['qc-checks'], refetchType: 'active' }),
      queryClient.invalidateQueries({ queryKey: ['qc'], refetchType: 'active' }),
      queryClient.invalidateQueries({ queryKey: ['iot-demo-context'], refetchType: 'active' }),
      queryClient.invalidateQueries({ queryKey: ['dashboard'], refetchType: 'active' }),
      queryClient.invalidateQueries({ queryKey: ['dashboardOverview'], refetchType: 'active' }),
    ]),
  });

  const submitQCInspectionMutation = useMutation({
    mutationFn: (payload: {
      sessionId: string;
      bundleQuantity: number;
      verifiedQty: number;
      defectiveQty: number;
      reworkQty: number;
      rejectedQty?: number;
      pendingInspectionQty?: number;
      defectCategory?: string;
      defectDescription?: string;
      defectSeverity?: string;
      remarks?: string;
      isFinalComplete?: boolean;
    }) => productionOrderService.submitQCInspection(orderId!, payload),
    onSuccess: () => Promise.all([
      queryClient.invalidateQueries({ queryKey: [TRACEABILITY_QUERY_KEY, String(orderId)], refetchType: 'active' }),
      queryClient.invalidateQueries({ queryKey: ['bundles'], refetchType: 'active' }),
      queryClient.invalidateQueries({ queryKey: ['qc-checks'], refetchType: 'active' }),
      queryClient.invalidateQueries({ queryKey: ['qc'], refetchType: 'active' }),
      queryClient.invalidateQueries({ queryKey: ['production-orders'], refetchType: 'active' }),
      queryClient.invalidateQueries({ queryKey: ['iot-demo-context'], refetchType: 'active' }),
      queryClient.invalidateQueries({ queryKey: ['dashboard'], refetchType: 'active' }),
      queryClient.invalidateQueries({ queryKey: ['dashboardOverview'], refetchType: 'active' }),
      queryClient.invalidateQueries({ queryKey: ['reports'], refetchType: 'active' }),
    ]),
  });

  const closeQCSessionMutation = useMutation({
    mutationFn: (sessionId: string) => productionOrderService.closeQCSession(orderId!, sessionId),
    onSuccess: () => Promise.all([
      queryClient.invalidateQueries({ queryKey: [TRACEABILITY_QUERY_KEY, String(orderId)], refetchType: 'active' }),
      queryClient.invalidateQueries({ queryKey: ['bundles'], refetchType: 'active' }),
      queryClient.invalidateQueries({ queryKey: ['qc-checks'], refetchType: 'active' }),
      queryClient.invalidateQueries({ queryKey: ['qc'], refetchType: 'active' }),
      queryClient.invalidateQueries({ queryKey: ['iot-demo-context'], refetchType: 'active' }),
      queryClient.invalidateQueries({ queryKey: ['dashboard'], refetchType: 'active' }),
      queryClient.invalidateQueries({ queryKey: ['dashboardOverview'], refetchType: 'active' }),
    ]),
  });

  const applyCorrectionMutation = useMutation({
    mutationFn: (payload: {
      entityType: 'ORDER' | 'BUNDLE' | 'QC' | 'ATTENDANCE';
      entityId: number | string;
      fieldName: string;
      previousValue: any;
      updatedValue: any;
      reason: string;
      modifiedBy: string;
    }) => productionOrderService.applyCorrection(orderId!, payload),
    onSuccess: () => Promise.all([
      queryClient.invalidateQueries({ queryKey: [TRACEABILITY_QUERY_KEY, String(orderId)], refetchType: 'active' }),
      queryClient.invalidateQueries({ queryKey: ['production-orders'], refetchType: 'active' }),
      queryClient.invalidateQueries({ queryKey: ['planning'], refetchType: 'active' }),
      queryClient.invalidateQueries({ queryKey: ['iot-demo-context'], refetchType: 'active' }),
      queryClient.invalidateQueries({ queryKey: ['dashboard'], refetchType: 'active' }),
      queryClient.invalidateQueries({ queryKey: ['dashboardOverview'], refetchType: 'active' }),
      queryClient.invalidateQueries({ queryKey: ['reports'], refetchType: 'active' }),
    ]),
  });

  return {
    data: query.data,
    traceability: query.data,
    isLoading: query.isLoading,
    isRefetching: query.isRefetching,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    startQCSession: startQCSessionMutation.mutateAsync,
    isStartingQC: startQCSessionMutation.isPending,
    submitQCInspection: submitQCInspectionMutation.mutateAsync,
    isSubmittingQC: submitQCInspectionMutation.isPending,
    closeQCSession: closeQCSessionMutation.mutateAsync,
    isClosingQC: closeQCSessionMutation.isPending,
    applyCorrection: applyCorrectionMutation.mutateAsync,
    isApplyingCorrection: applyCorrectionMutation.isPending
  };
}

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { productionOrderService } from '../services/productionOrder.service';
import type { ProductionOrderFormValues } from '../types/production-order.types';

export function useProductionOrders() {
  return useQuery({
    queryKey: ['production-orders'],
    queryFn: () => productionOrderService.getProductionOrders(),
  });
}

export function useProductionOrder(id: string | null) {
  return useQuery({
    queryKey: ['production-orders', id],
    queryFn: () => (id ? productionOrderService.getProductionOrder(id) : null),
    enabled: !!id,
  });
}

export function useCreateProductionOrder() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (data: ProductionOrderFormValues) => productionOrderService.createProductionOrder(data),
    onSuccess: () => Promise.all([
      queryClient.invalidateQueries({ queryKey: ['production-orders'], refetchType: 'active' }),
      queryClient.invalidateQueries({ queryKey: ['planning'], refetchType: 'active' }),
      queryClient.invalidateQueries({ queryKey: ['dashboard'], refetchType: 'active' }),
      queryClient.invalidateQueries({ queryKey: ['dashboardOverview'], refetchType: 'active' }),
      queryClient.invalidateQueries({ queryKey: ['iot-demo-context'], refetchType: 'active' }),
      queryClient.invalidateQueries({ queryKey: ['reports'], refetchType: 'active' }),
    ]),
  });
}

export function useUpdateProductionOrder() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<ProductionOrderFormValues> }) => 
      productionOrderService.updateProductionOrder(id, data),
    onSuccess: (_, variables) => Promise.all([
      queryClient.invalidateQueries({ queryKey: ['production-orders'], refetchType: 'active' }),
      queryClient.invalidateQueries({ queryKey: ['production-orders', variables.id], refetchType: 'active' }),
      queryClient.invalidateQueries({ queryKey: ['order-traceability', String(variables.id)], refetchType: 'active' }),
      queryClient.invalidateQueries({ queryKey: ['planning'], refetchType: 'active' }),
      queryClient.invalidateQueries({ queryKey: ['dashboard'], refetchType: 'active' }),
      queryClient.invalidateQueries({ queryKey: ['dashboardOverview'], refetchType: 'active' }),
      queryClient.invalidateQueries({ queryKey: ['iot-demo-context'], refetchType: 'active' }),
      queryClient.invalidateQueries({ queryKey: ['reports'], refetchType: 'active' }),
    ]),
  });
}

export function useUpdateProductionOrderStatus() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => 
      productionOrderService.updateStatus(id, status),
    onSuccess: (_, variables) => Promise.all([
      queryClient.invalidateQueries({ queryKey: ['production-orders'], refetchType: 'active' }),
      queryClient.invalidateQueries({ queryKey: ['production-orders', variables.id], refetchType: 'active' }),
      queryClient.invalidateQueries({ queryKey: ['order-traceability', String(variables.id)], refetchType: 'active' }),
      queryClient.invalidateQueries({ queryKey: ['planning'], refetchType: 'active' }),
      queryClient.invalidateQueries({ queryKey: ['dashboard'], refetchType: 'active' }),
      queryClient.invalidateQueries({ queryKey: ['dashboardOverview'], refetchType: 'active' }),
      queryClient.invalidateQueries({ queryKey: ['iot-demo-context'], refetchType: 'active' }),
      queryClient.invalidateQueries({ queryKey: ['reports'], refetchType: 'active' }),
    ]),
  });
}

export function useDeleteProductionOrder() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (id: string) => productionOrderService.deleteProductionOrder(id),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['production-orders'], refetchType: 'active' }),
        queryClient.invalidateQueries({ queryKey: ['machines'], refetchType: 'active' }),
        queryClient.invalidateQueries({ queryKey: ['attendances'], refetchType: 'active' }),
        queryClient.invalidateQueries({ queryKey: ['planning'], refetchType: 'active' }),
        queryClient.invalidateQueries({ queryKey: ['iot-demo-context'], refetchType: 'active' }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'], refetchType: 'active' }),
        queryClient.invalidateQueries({ queryKey: ['dashboardOverview'], refetchType: 'active' }),
        queryClient.invalidateQueries({ queryKey: ['reports'], refetchType: 'active' }),
      ]);
      import('@/features/machine/store/machine.store').then(m => {
        m.useMachineStore.getState().triggerRefresh();
      });
    },
  });
}

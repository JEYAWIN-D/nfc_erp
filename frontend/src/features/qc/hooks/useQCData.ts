import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { qcService } from '../services/qc.service';

export const QC_KEYS = {
  allocations: (filters?: any) => ['qc', 'allocations', filters] as const,
  allocation: (id: number) => ['qc', 'allocation', id] as const,
  history: (orderId: number) => ['qc', 'history', orderId] as const,
  sessions: (filters?: any) => ['qc', 'sessions', filters] as const,
  session: (id: string) => ['qc', 'session', id] as const,
  defects: (filters?: any) => ['qc', 'defects', filters] as const,
  categories: () => ['qc', 'categories'] as const,
  dashboard: (filters?: any) => ['qc', 'dashboard', filters] as const,
  projectReport: (orderId: number) => ['qc', 'report', 'project', orderId] as const,
  factoryReport: (filters?: any) => ['qc', 'report', 'factory', filters] as const,
  staffReport: (filters?: any) => ['qc', 'report', 'staff', filters] as const,
  rules: () => ['qc', 'rules'] as const,
};

export function useQCAllocations(filters?: any) {
  return useQuery({
    queryKey: QC_KEYS.allocations(filters),
    queryFn: () => qcService.getAllocations(filters),
  });
}

export function useQCAllocationHistory(orderId: number) {
  return useQuery({
    queryKey: QC_KEYS.history(orderId),
    queryFn: () => qcService.getAllocationHistory(orderId),
    enabled: !!orderId,
  });
}

export function useQCSessions(filters?: any) {
  return useQuery({
    queryKey: QC_KEYS.sessions(filters),
    queryFn: () => qcService.getSessions(filters),
    refetchInterval: 5000,
  });
}

export function useQCSession(id?: string) {
  return useQuery({
    queryKey: QC_KEYS.session(id || ''),
    queryFn: () => qcService.getSessionById(id!),
    enabled: !!id,
    refetchInterval: 3000,
  });
}

export function useQCDefects(filters?: any) {
  return useQuery({
    queryKey: QC_KEYS.defects(filters),
    queryFn: () => qcService.getDefects(filters),
    refetchInterval: 5000,
  });
}

export function useQCDefectCategories() {
  return useQuery({
    queryKey: QC_KEYS.categories(),
    queryFn: () => qcService.getDefectCategories(),
  });
}

export function useQCDashboard(filters?: any) {
  return useQuery({
    queryKey: QC_KEYS.dashboard(filters),
    queryFn: () => qcService.getQCDashboard(filters),
    refetchInterval: 5000,
  });
}

export function useQCProjectReport(orderId?: number) {
  return useQuery({
    queryKey: QC_KEYS.projectReport(orderId || 0),
    queryFn: () => qcService.getProjectReport(orderId!),
    enabled: !!orderId,
  });
}

export function useQCFactoryReport(filters?: any) {
  return useQuery({
    queryKey: QC_KEYS.factoryReport(filters),
    queryFn: () => qcService.getFactoryReport(filters),
  });
}

export function useQCStaffReport(filters?: any) {
  return useQuery({
    queryKey: QC_KEYS.staffReport(filters),
    queryFn: () => qcService.getStaffAllocationReport(filters),
  });
}

export function useQCRules() {
  return useQuery({
    queryKey: QC_KEYS.rules(),
    queryFn: () => qcService.getInspectionRules(),
  });
}

export const useQCStaffAllocationReport = useQCStaffReport;
export const useQCInspectionRules = useQCRules;

export function useQCMutations() {
  const qc = useQueryClient();

  const invalidateAllocationRelated = () => Promise.all([
    qc.invalidateQueries({ queryKey: ['qc', 'allocations'], refetchType: 'active' }),
    qc.invalidateQueries({ queryKey: ['qc', 'history'], refetchType: 'active' }),
    qc.invalidateQueries({ queryKey: ['qc', 'report', 'staff'], refetchType: 'active' }),
    qc.invalidateQueries({ queryKey: ['qc-staff'], refetchType: 'active' }),
    qc.invalidateQueries({ queryKey: ['planning'], refetchType: 'active' }),
    qc.invalidateQueries({ queryKey: ['production-orders'], refetchType: 'active' }),
    qc.invalidateQueries({ queryKey: ['order-traceability'], refetchType: 'active' }),
    qc.invalidateQueries({ queryKey: ['iot-demo-context'], refetchType: 'active' }),
    qc.invalidateQueries({ queryKey: ['dashboard'], refetchType: 'active' }),
    qc.invalidateQueries({ queryKey: ['dashboardOverview'], refetchType: 'active' }),
  ]);

  const invalidateInspectionRelated = () => Promise.all([
    qc.invalidateQueries({ queryKey: ['qc'], refetchType: 'active' }),
    qc.invalidateQueries({ queryKey: ['bundles'], refetchType: 'active' }),
    qc.invalidateQueries({ queryKey: ['qc-checks'], refetchType: 'active' }),
    qc.invalidateQueries({ queryKey: ['production-orders'], refetchType: 'active' }),
    qc.invalidateQueries({ queryKey: ['order-traceability'], refetchType: 'active' }),
    qc.invalidateQueries({ queryKey: ['planning'], refetchType: 'active' }),
    qc.invalidateQueries({ queryKey: ['iot-demo-context'], refetchType: 'active' }),
    qc.invalidateQueries({ queryKey: ['dashboard'], refetchType: 'active' }),
    qc.invalidateQueries({ queryKey: ['dashboardOverview'], refetchType: 'active' }),
    qc.invalidateQueries({ queryKey: ['reports'], refetchType: 'active' }),
  ]);

  const allocateStaff = useMutation({
    mutationFn: qcService.allocateStaff,
    onSuccess: invalidateAllocationRelated,
  });

  const updateAllocation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: any }) => qcService.updateAllocation(id, data),
    onSuccess: invalidateAllocationRelated,
  });

  const swapStaff = useMutation({
    mutationFn: qcService.swapStaff,
    onSuccess: invalidateAllocationRelated,
  });

  const transferLocation = useMutation({
    mutationFn: qcService.transferLocation,
    onSuccess: invalidateAllocationRelated,
  });

  const deleteAllocation = useMutation({
    mutationFn: ({ id, reason }: { id: number; reason?: string }) => qcService.deleteAllocation(id, reason),
    onSuccess: invalidateAllocationRelated,
  });

  const handleTap = useMutation({
    mutationFn: qcService.handleTap,
    onSuccess: invalidateInspectionRelated,
  });

  const submitInspection = useMutation({
    mutationFn: ({ sessionId, data }: { sessionId: string; data: any }) => qcService.submitInspection(sessionId, data),
    onSuccess: invalidateInspectionRelated,
  });

  const supervisorClose = useMutation({
    mutationFn: ({ sessionId, data }: { sessionId: string; data: any }) => qcService.supervisorClose(sessionId, data),
    onSuccess: invalidateInspectionRelated,
  });

  const updateDefect = useMutation({
    mutationFn: ({ id, data }: { id: number; data: any }) => qcService.updateDefect(id, data),
    onSuccess: invalidateInspectionRelated,
  });

  return {
    allocateStaff,
    updateAllocation,
    swapStaff,
    transferLocation,
    deleteAllocation,
    handleTap,
    submitInspection,
    supervisorClose,
    updateDefect,
  };
}

const DEPARTMENTS = ["Stitching", "Finishing", "Packing"];
const OPERATIONS = ["Collar Stitching", "Side Seam", "Hemming", "Button Attach"];
const WORKERS = ["W-1042 (John Doe)", "W-1043 (Jane Smith)", "W-1044 (Alice Fox)"];
const MACHINES = ["MCH-1001", "MCH-1002", "MCH-2001"];
const POS = ["PO-2026001", "PO-2026002"];
const INSPECTORS = ["Insp-01 (Sarah)", "Insp-02 (Mike)"];
const BUNDLES = ["BND-10041", "BND-10042", "BND-10043"];

export function useQCRecords() {
  const { data: rawSessions = [] } = useQCSessions();

  return {
    inspections: [],
    stats: { passed: 0, failed: 0, rework: 0, pending: 0, passPercentage: "0.0" },
    addInspection: (_: any) => {},
    DEPARTMENTS,
    OPERATIONS,
    WORKERS,
    MACHINES,
    POS,
    INSPECTORS,
    BUNDLES,
  };
}

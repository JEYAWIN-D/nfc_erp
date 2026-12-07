export type HardwareMode = 'SIMULATOR' | 'HARDWARE_MQTT';

export interface DemoActivityLog {
  id: string;
  timestamp: string;
  category: 'ATTENDANCE' | 'MACHINE' | 'BUNDLE' | 'SYSTEM';
  eventType: string;
  message: string;
  details?: any;
}

export interface ToggleWorkerResponse {
  success: boolean;
  status: 'PRESENT' | 'ABSENT';
  workerName: string;
  machineAutoIdled: boolean;
  message: string;
}

export interface ToggleMachineResponse {
  success: boolean;
  machineId: number;
  machineCode: string;
  status: string;
  message: string;
}

export interface AdvanceBundleResponse {
  success: boolean;
  bundleId: number;
  bundleNumber: string;
  status: string;
  completedQuantity: number;
  totalQuantity: number;
  updatedBundle?: any;
  message: string;
}

export interface VerifyBundleQCPayload {
  bundleId: number;
  qcStaffId?: number;
  defectiveQty: number;
  defectCategory?: string;
  severity?: 'MINOR' | 'MAJOR' | 'CRITICAL';
  notes?: string;
  returnToOperationId?: number;
}

export interface VerifyBundleQCResponse {
  success: boolean;
  bundleId: number;
  verifiedQty: number;
  defectiveQty: number;
  updatedBundle?: any;
  reworkBundle?: any;
  message: string;
}

export interface OrderWorkflowContext {
  orders: any[];
  selectedOrder: any | null;
  tasks: any[];
  qcAllocations?: any[];
  availableOperators?: any[];
  operations: any[];
  bundles: any[];
  attendances?: any[];
  workerTimingStats?: Record<string, any>;
}

export interface SetOperatorLeavePayload {
  workerId: number;
  attendanceStatus: 'PRESENT' | 'ON_LEAVE' | 'ABSENT';
  productionOrderId?: number;
}

export interface SwapOperatorPayload {
  productionOrderId: number;
  operationId?: number;
  machineId?: number;
  currentWorkerId: number;
  replacementWorkerId: number;
  reason?: string;
}

export interface IIoTProviderStrategy {
  modeName: HardwareMode;
  getContext(orderId?: number): Promise<OrderWorkflowContext>;
  toggleWorker(workerId: number): Promise<ToggleWorkerResponse>;
  toggleMachine(machineId: number, targetStatus?: string): Promise<ToggleMachineResponse>;
  advanceBundle(bundleId: number, workerId?: number, qcStaffId?: number, verifyDirect?: boolean): Promise<AdvanceBundleResponse>;
  verifyBundleQC?(payload: VerifyBundleQCPayload): Promise<VerifyBundleQCResponse>;
  setOperatorLeave?(payload: SetOperatorLeavePayload): Promise<any>;
  swapOperator?(payload: SwapOperatorPayload): Promise<any>;
  resetDemo(productionOrderId?: number): Promise<{ success: boolean; message: string }>;
  getLogs(): Promise<DemoActivityLog[]>;
}

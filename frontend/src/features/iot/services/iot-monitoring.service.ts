import apiClient from '@/services/axios';

export interface IotCommandLog {
  id: number;
  command_uuid: string;
  command_type: string;
  device_id: string;
  machine_id?: number | null;
  seat_id?: string | null;
  order_id?: number | null;
  operation_id?: number | null;
  staff_id?: number | null;
  nfc_id?: string | null;
  bundle_id?: number | null;
  configuration_version: number;
  request_payload: any;
  delivery_status: string;
  acknowledgement_status: string;
  device_acknowledgement?: any;
  response_time_ms?: number | null;
  retry_count: number;
  error_details?: string | null;
  sent_at?: string;
  acknowledged_at?: string | null;
  created_at: string;
}

export interface IotEventLog {
  id: number;
  eventUuid: string;
  deviceId: string;
  eventType: string;
  machineId?: number | null;
  workerId?: number | null;
  bundleId?: number | null;
  orderId?: number | null;
  operationId?: number | null;
  eventTimestamp: string;
  receivedTimestamp: string;
  validationResult: string;
  rejectionReason?: string | null;
  processingStatus: string;
  rawPayload?: string | null;
  seat_id?: string | null;
  nfc_id?: string | null;
  parsed_data?: any;
  processing_duration_ms?: number | null;
}

export interface LiveMachineStatusItem {
  machineId: number;
  machineCode: string;
  machineName: string;
  roomName: string;
  rowIndex: number;
  seatId: string;
  plannedOperator: string | null;
  actualOperator: string | null;
  nfcStatus: string;
  lastNfcTapTime: string | null;
  activeBundle: string | null;
  currentOperation: string | null;
  machineStatus: string;
  deviceConnectivity: string;
  lastHeartbeat: string | null;
  terminalCode: string | null;
  configSyncStatus: string;
  commandVersion: number;
}

export interface IotMonitoringStats {
  commands: {
    total: number;
    acknowledged: number;
    pending: number;
    syncRate: number;
  };
  events: {
    total: number;
    valid: number;
    mismatch: number;
    rejectionRate: number;
  };
  terminals: {
    total: number;
    online: number;
    offline: number;
  };
  activeSessions: number;
  avgLatencyMs: number;
}

export const iotMonitoringApi = {
  async getCommands(params?: any) {
    const { data } = await apiClient.get('/iot/monitoring/commands', { params });
    return data.data;
  },

  async getEvents(params?: any) {
    const { data } = await apiClient.get('/iot/monitoring/events', { params });
    return data.data;
  },

  async getSessions(params?: any) {
    const { data } = await apiClient.get('/iot/monitoring/sessions', { params });
    return data.data;
  },

  async getMachineStatus(): Promise<LiveMachineStatusItem[]> {
    const { data } = await apiClient.get('/iot/monitoring/machine-status');
    return data.data;
  },

  async getStats(): Promise<IotMonitoringStats> {
    const { data } = await apiClient.get('/iot/monitoring/stats');
    return data.data;
  },

  async retryCommand(commandUuid: string) {
    const { data } = await apiClient.post(`/iot/command/${commandUuid}/retry`);
    return data.data;
  },

  async simulateAck(commandUuid: string, deviceId?: string) {
    const { data } = await apiClient.post('/iot/simulate/device-ack', { commandUuid, deviceId });
    return data.data;
  },

  async simulateNfcTap(deviceId: string, nfcId: string, seatId?: string) {
    const { data } = await apiClient.post('/iot/simulate/nfc-tap', { deviceId, nfcId, seatId });
    return data.data;
  },

  async simulateBundleScan(deviceId: string, tagCode: string) {
    const { data } = await apiClient.post('/iot/simulate/bundle-scan', { deviceId, tagCode });
    return data.data;
  }
};


import prisma from '../../../config/prisma';
import { websocketService, WEBSOCKET_EVENTS } from '../../websocket';

export interface SendCommandParams {
  commandType: string;
  deviceId: string;
  machineId?: number;
  seatId?: string;
  orderId?: number;
  operationId?: number;
  staffId?: number;
  nfcId?: string;
  bundleId?: number;
  configurationVersion?: number;
  payload?: any;
}

export class IotCommandService {
  /**
   * Generates and dispatches an IoT Command from ERP to a physical or simulated device.
   * Records the command in `iot_command_logs` and broadcasts over WebSockets.
   */
  async sendCommand(params: SendCommandParams) {
    const commandUuid = `CMD-${Date.now()}-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;
    const sentAt = new Date();

    // Mask NFC ID for sensitive data protection
    const maskedNfc = params.nfcId ? params.nfcId.replace(/^(NFC-).*(..)$/, '$1***$2') : undefined;

    const requestPayload = {
      event_type: params.commandType,
      command_id: commandUuid,
      device_id: params.deviceId,
      machine_id: params.machineId,
      seat_id: params.seatId,
      order_id: params.orderId,
      operation_id: params.operationId,
      assigned_staff_id: params.staffId,
      nfc_id: params.nfcId,
      configuration_version: params.configurationVersion || 1,
      timestamp: sentAt.toISOString(),
      ...(params.payload || {})
    };

    // 1. Insert into database
    const commandLog = await (prisma as any).iot_command_logs.create({
      data: {
        command_uuid: commandUuid,
        command_type: params.commandType,
        device_id: params.deviceId,
        machine_id: params.machineId || null,
        seat_id: params.seatId || null,
        order_id: params.orderId || null,
        operation_id: params.operationId || null,
        staff_id: params.staffId || null,
        nfc_id: maskedNfc || null,
        bundle_id: params.bundleId || null,
        configuration_version: params.configurationVersion || 1,
        request_payload: requestPayload,
        delivery_status: 'SENT',
        acknowledgement_status: 'PENDING',
        retry_count: 0,
        sent_at: sentAt
      }
    });

    // 2. Publish to WebSockets for real-time edge devices and monitoring screen
    websocketService.publish('iot.command', commandLog);
    websocketService.publish(`terminal.${params.deviceId}.command`, requestPayload);
    websocketService.broadcast('IOT_COMMAND_SENT', commandLog);

    return commandLog;
  }

  /**
   * Records a hardware acknowledgement response from an IoT device.
   */
  async acknowledgeCommand(commandUuid: string, deviceAcknowledgement: any) {
    const existing = await (prisma as any).iot_command_logs.findUnique({
      where: { command_uuid: commandUuid }
    });

    if (!existing) {
      throw new Error(`Command with UUID ${commandUuid} not found.`);
    }

    if (existing.acknowledgement_status === 'ACKNOWLEDGED') {
      return existing; // Idempotent handling
    }

    const ackStatus = String(deviceAcknowledgement?.status || '').toUpperCase();
    const isFailure = ackStatus === 'FAILED' || ackStatus === 'REJECTED' || ackStatus === 'ERROR';

    const acknowledgedAt = new Date();
    const sentTime = existing.sent_at ? new Date(existing.sent_at).getTime() : acknowledgedAt.getTime();
    const responseTimeMs = Math.max(0, acknowledgedAt.getTime() - sentTime);

    const updated = await (prisma as any).iot_command_logs.update({
      where: { command_uuid: commandUuid },
      data: {
        acknowledgement_status: isFailure ? 'FAILED' : 'ACKNOWLEDGED',
        delivery_status: isFailure ? 'FAILED' : 'ACKNOWLEDGED',
        device_acknowledgement: deviceAcknowledgement,
        acknowledged_at: acknowledgedAt,
        response_time_ms: responseTimeMs,
        updated_at: acknowledgedAt
      }
    });

    websocketService.publish('iot.command.ack', updated);
    websocketService.broadcast('IOT_COMMAND_ACKNOWLEDGED', updated);
    websocketService.publish(WEBSOCKET_EVENTS.DASHBOARD_REFRESH, {});

    return updated;
  }

  /**
   * Re-transmits an unacknowledged or failed command to the IoT device.
   */
  async retryCommand(commandUuid: string) {
    const existing = await (prisma as any).iot_command_logs.findUnique({
      where: { command_uuid: commandUuid }
    });

    if (!existing) {
      throw new Error(`Command ${commandUuid} not found`);
    }

    const retryTime = new Date();
    const updated = await (prisma as any).iot_command_logs.update({
      where: { command_uuid: commandUuid },
      data: {
        retry_count: (existing.retry_count || 0) + 1,
        delivery_status: 'RETRYING',
        sent_at: retryTime,
        updated_at: retryTime
      }
    });

    websocketService.publish('iot.command', updated);
    websocketService.publish(`terminal.${existing.device_id}.command`, existing.request_payload);
    websocketService.broadcast('IOT_COMMAND_RETRY', updated);

    return updated;
  }
}

export const iotCommandService = new IotCommandService();


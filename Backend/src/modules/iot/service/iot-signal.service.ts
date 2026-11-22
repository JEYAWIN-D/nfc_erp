import prisma from '../../../config/prisma';
import { websocketService, WEBSOCKET_EVENTS } from '../../websocket';
import { iotCommandService } from './iot-command.service';

export interface IncomingIotSignal {
  event_id?: string;
  event_type: string;
  device_id: string;
  machine_id?: string | number;
  seat_id?: string;
  nfc_id?: string;
  tag_code?: string;
  bundle_id?: string | number;
  operation_id?: number;
  event_timestamp?: string;
  payload?: any;
}

export class IotSignalService {
  /**
   * Main entrypoint for processing any incoming hardware signal from an IoT edge terminal.
   * Performs deduplication, database transaction, audit logging, and WebSocket broadcasting.
   */
  async processSignal(signal: IncomingIotSignal) {
    const startTime = Date.now();
    const eventUuid = signal.event_id || `IOT-EVT-${Date.now()}-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;
    const receivedTimestamp = new Date();
    const eventTimestamp = signal.event_timestamp ? new Date(signal.event_timestamp) : receivedTimestamp;

    // Mask sensitive NFC card ID for audit storage
    const maskedNfc = signal.nfc_id ? signal.nfc_id.replace(/^(NFC-).*(..)$/, '$1***$2') : undefined;

    // Check for duplicate event within 2 seconds
    if (signal.event_id && (prisma as any).iot_event_logs?.findUnique) {
      const existing = await (prisma as any).iot_event_logs.findUnique({
        where: { eventUuid: signal.event_id }
      });
      if (existing) {
        return {
          success: false,
          duplicate: true,
          action: "IGNORED_DUPLICATE",
          message: "Duplicate event suppressed",
          eventUuid: existing.eventUuid
        };
      }
    }

    try {
      let result: any = null;
      let validationResult = "VALID";
      let rejectionReason: string | undefined = undefined;

      const normalizedEventType = (signal.event_type || '').toUpperCase();
      switch (normalizedEventType) {
        case "STAFF_NFC_TAP":
        case "STAFF_TAP":
        case "OPERATOR_TAP":
        case "OPERATOR_NFC_TAP":
        case "USER_TAP":
        case "TAP":
        case "LOGIN":
          result = await this.handleStaffNfcTap(signal);
          validationResult = result.success ? "VALID" : (result.mismatch ? "MISMATCH" : "INVALID");
          rejectionReason = result.reason;
          break;

        case "STAFF_LOGOUT":
        case "OPERATOR_LOGOUT":
        case "LOGOUT":
          result = await this.handleStaffLogout(signal);
          validationResult = result.success ? "VALID" : "INVALID";
          rejectionReason = result.reason;
          break;

        case "BUNDLE_SCAN":
        case "BUNDLE_OPEN":
        case "BUNDLE_CLOSE":
        case "BUNDLE_TAP":
        case "TAG_SCAN":
        case "TAG_TAP":
        case "SCAN":
          result = await this.handleBundleScan(signal);
          validationResult = result.success ? "VALID" : "INVALID";
          rejectionReason = result.reason;
          break;

        case "MACHINE_RUNNING":
        case "MACHINE_STOPPED":
        case "MACHINE_IDLE":
        case "MACHINE_FAULT":
        case "EMERGENCY_STOP":
          result = await this.handleMachineStatusSignal(signal);
          validationResult = "VALID";
          break;

        case "QC_SCAN":
        case "QC_DECISION":
          result = await this.handleQcSignal(signal);
          validationResult = result.success ? "VALID" : "INVALID";
          rejectionReason = result.reason;
          break;

        case "DEVICE_ONLINE":
        case "HEARTBEAT":
          result = await this.handleHeartbeatSignal(signal);
          validationResult = "VALID";
          break;

        default:
          validationResult = "UNSUPPORTED_EVENT";
          result = { success: false, reason: `Unsupported event type: ${signal.event_type}` };
          rejectionReason = result.reason;
      }

      const durationMs = Date.now() - startTime;

      // Record in iot_event_logs if model is available
      if ((prisma as any).iot_event_logs?.create) {
        await (prisma as any).iot_event_logs.create({
          data: {
            eventUuid,
            deviceId: signal.device_id,
            eventType: signal.event_type,
            machineId: typeof signal.machine_id === 'number' ? signal.machine_id : (result.machineId || null),
            workerId: result.workerId || null,
            bundleId: result.bundleId || null,
            orderId: result.orderId || null,
            operationId: signal.operation_id || result.operationId || null,
            eventTimestamp,
            receivedTimestamp,
            validationResult,
            rejectionReason: rejectionReason || null,
            processingStatus: result.success ? "PROCESSED" : "REJECTED",
            rawPayload: JSON.stringify(signal),
            seat_id: signal.seat_id || result.seatId || null,
            nfc_id: maskedNfc || null,
            parsed_data: result,
            processing_duration_ms: durationMs
          }
        });
      }

      // Broadcast incoming signal to live monitoring feed
      websocketService.publish('iot.signal', {
        eventUuid,
        eventType: signal.event_type,
        deviceId: signal.device_id,
        validationResult,
        result,
        durationMs,
        timestamp: receivedTimestamp.toISOString()
      });

      return {
        eventUuid,
        ...result,
        durationMs
      };
    } catch (err: any) {
      const durationMs = Date.now() - startTime;
      if ((prisma as any).iot_event_logs?.create) {
        await (prisma as any).iot_event_logs.create({
          data: {
            eventUuid,
            deviceId: signal.device_id,
            eventType: signal.event_type,
            eventTimestamp,
            receivedTimestamp,
            validationResult: "ERROR",
            rejectionReason: err.message,
            processingStatus: "FAILED",
            rawPayload: JSON.stringify(signal),
            processing_duration_ms: durationMs
          }
        });
      }
      throw err;
    }
  }

  /**
   * Direction B: Process NFC Staff Card Tap at a machine terminal.
   * Performs the 9 validation checks specified in Section 4.
   */
  private async handleStaffNfcTap(signal: IncomingIotSignal) {
    const nfcId = signal.nfc_id || (signal as any).nfcId || (signal as any).card_id || (signal as any).cardId || (signal as any).workerCardId;
    const deviceId = signal.device_id || (signal as any).deviceId || (signal as any).terminal_code || (signal as any).terminalCode;

    if (!nfcId) {
      return { success: false, reason: "NFC card identifier is required" };
    }

    // 1. Check whether terminal/device is registered
    const terminal = await prisma.terminal.findUnique({
      where: { terminalCode: deviceId },
      include: { machine: { include: { room: true } } }
    });

    if (!terminal) {
      return { success: false, reason: `IoT Device ${deviceId} is not registered in system.` };
    }

    const machine = terminal.machine;
    if (!machine) {
      return { success: false, reason: `Terminal ${deviceId} is not mapped to any machine.` };
    }

    // 2. Check machine active
    if (machine.status !== "ACTIVE") {
      return { success: false, reason: `Machine ${machine.machineCode} is currently inactive or under maintenance.` };
    }

    // 3. Identify worker by NFC ID
    const worker = await prisma.worker.findUnique({
      where: { nfcCardId: nfcId },
      include: { grade: true, department: true }
    });

    if (!worker) {
      return {
        success: false,
        action: "REJECTED",
        reason: "Worker ID card not recognized in system registry.",
        machineId: machine.id,
        seatId: `R${machine.rowIndex || 1}-S${machine.positionIndex || 1}`
      };
    }

    // 4. Check worker eligibility / active status
    if (worker.status !== "ACTIVE") {
      return {
        success: false,
        action: "REJECTED",
        reason: `Worker ${worker.firstName} ${worker.lastName} (${worker.employeeCode}) is suspended or inactive.`,
        workerId: worker.id,
        machineId: machine.id
      };
    }

    // 5. Check worker's active assignment
    const activeAssignment = await prisma.assignment.findFirst({
      where: { workerId: worker.id, status: "ACTIVE" },
      include: { machine: true, operation: true }
    });

    // 6. Check machine's assigned worker
    const machineAssignment = await prisma.assignment.findFirst({
      where: { machineId: machine.id, status: "ACTIVE" },
      include: { worker: true, operation: true }
    });

    const seatId = signal.seat_id || `R${machine.rowIndex || 1}-S${machine.positionIndex || 1}`;

    // Case A: Worker is assigned to THIS machine -> MATCH!
    if (machineAssignment && machineAssignment.workerId === worker.id) {
      // Register or update active operator session
      const sessionUuid = `SESS-${Date.now()}-${worker.id}`;
      
      // Close any previous session on this machine
      if ((prisma as any).operator_sessions?.updateMany) {
        await (prisma as any).operator_sessions.updateMany({
          where: { machine_id: machine.id, status: 'ACTIVE' },
          data: {
            status: 'REPLACED',
            logout_time: new Date(),
            logout_reason: 'Replaced by new verified login'
          }
        });
      }

      // Create new active operator session
      if ((prisma as any).operator_sessions?.create) {
        await (prisma as any).operator_sessions.create({
          data: {
            session_uuid: sessionUuid,
            machine_id: machine.id,
            worker_id: worker.id,
            terminal_id: terminal.id,
            seat_id: seatId,
            nfc_card_id: signal.nfc_id,
            login_time: new Date(),
            status: 'ACTIVE'
          }
        });
      }

      // Update terminal heartbeat
      await prisma.terminal.update({
        where: { id: terminal.id },
        data: { lastHeartbeat: new Date() }
      });

      // Automatically register attendance IN if not already recorded today
      try {
        const todayStart = new Date();
        todayStart.setHours(0, 0, 0, 0);

        const existingAttendance = await prisma.attendance.findFirst({
          where: {
            workerId: worker.id,
            shiftId: machineAssignment.shiftId,
            attendanceType: 'IN',
            tapTime: { gte: todayStart }
          }
        });

        if (!existingAttendance) {
          const newAttendance = await prisma.attendance.create({
            data: {
              workerId: worker.id,
              assignmentId: machineAssignment.id,
              terminalId: terminal.id,
              machineId: machine.id,
              shiftId: machineAssignment.shiftId,
              attendanceType: 'IN',
              tapTime: new Date()
            }
          });
          websocketService.publish(WEBSOCKET_EVENTS.ATTENDANCE_IN, newAttendance);
          websocketService.publish(WEBSOCKET_EVENTS.ATTENDANCE_UPDATED, newAttendance);
        }
      } catch (attErr) {
        console.warn('Attendance tap record non-blocking warning:', attErr);
      }

      // Broadcast verified operator login
      websocketService.publish('iot.operator.verified', {
        machineId: machine.id,
        machineCode: machine.machineCode,
        seatId,
        workerId: worker.id,
        workerName: `${worker.firstName} ${worker.lastName}`,
        workerCode: worker.employeeCode,
        operation: machineAssignment.operation.operationName,
        sessionUuid
      });

      websocketService.publish(WEBSOCKET_EVENTS.MACHINE_UPDATED, {
        id: machine.id,
        operator: `${worker.firstName} ${worker.lastName}`,
        operatorStatus: 'Verified'
      });

      return {
        success: true,
        action: "OPERATOR_VERIFIED",
        message: `Operator ${worker.firstName} ${worker.lastName} verified at machine ${machine.machineCode} (${seatId})`,
        workerId: worker.id,
        workerName: `${worker.firstName} ${worker.lastName}`,
        workerCode: worker.employeeCode,
        machineId: machine.id,
        machineCode: machine.machineCode,
        seatId,
        operationId: machineAssignment.operationId,
        operationName: machineAssignment.operation.operationName,
        sessionUuid
      };
    }

    // Case B: Worker is assigned to a DIFFERENT machine
    if (activeAssignment && activeAssignment.machineId !== machine.id) {
      websocketService.publish('iot.operator.rejected', {
        machineId: machine.id,
        machineCode: machine.machineCode,
        attemptedWorker: `${worker.firstName} ${worker.lastName}`,
        assignedMachine: activeAssignment.machine.machineCode,
        reason: `Worker assigned to machine ${activeAssignment.machine.machineCode}, not ${machine.machineCode}.`
      });

      return {
        success: false,
        mismatch: true,
        action: "REJECTED",
        reason: `Assigned person tapped wrong machine: ${worker.firstName} is allocated to ${activeAssignment.machine.machineCode}, but tapped ${machine.machineCode} (${seatId}).`,
        workerId: worker.id,
        attemptedWorker: `${worker.firstName} ${worker.lastName}`,
        assignedMachine: activeAssignment.machine.machineCode,
        machineId: machine.id,
        seatId
      };
    }

    // Case C: Wrong person tapped (Machine is assigned to someone else)
    const expectedWorkerName = machineAssignment 
      ? `${machineAssignment.worker.firstName} ${machineAssignment.worker.lastName}`
      : "None (Unassigned)";

    websocketService.publish('iot.operator.rejected', {
      machineId: machine.id,
      machineCode: machine.machineCode,
      attemptedWorker: `${worker.firstName} ${worker.lastName}`,
      expectedWorker: expectedWorkerName,
      reason: `Mismatched operator: Machine ${machine.machineCode} is planned for ${expectedWorkerName}.`
    });

    return {
      success: false,
      mismatch: true,
      action: "REJECTED",
      reason: `Wrong person tapped: Machine ${machine.machineCode} is assigned to ${expectedWorkerName}, but ${worker.firstName} tapped.`,
      workerId: worker.id,
      machineId: machine.id,
      expectedWorker: expectedWorkerName,
      attemptedWorker: `${worker.firstName} ${worker.lastName}`,
      seatId
    };
  }

  /**
   * Direction B: Process Operator Logout from machine.
   */
  private async handleStaffLogout(signal: IncomingIotSignal) {
    const deviceId = signal.device_id || (signal as any).deviceId || (signal as any).terminal_code || (signal as any).terminalCode;
    const terminal = await prisma.terminal.findUnique({
      where: { terminalCode: deviceId },
      include: { machine: true }
    });

    if (!terminal?.machine) {
      return { success: false, reason: "Terminal not mapped to machine" };
    }

    const machine = terminal.machine;
    const logoutTime = new Date();

    // Find active session
    const activeSession = (prisma as any).operator_sessions?.findFirst ? await (prisma as any).operator_sessions.findFirst({
      where: { machine_id: machine.id, status: 'ACTIVE' }
    }) : null;

    if (!activeSession) {
      return { success: true, action: "ALREADY_LOGGED_OUT", message: "No active session found on machine" };
    }

    const durationMinutes = Math.round((logoutTime.getTime() - new Date(activeSession.login_time).getTime()) / 60000);

    let updatedSession: any = null;
    if ((prisma as any).operator_sessions?.update) {
      updatedSession = await (prisma as any).operator_sessions.update({
        where: { id: activeSession.id },
        data: {
          status: 'LOGGED_OUT',
          logout_time: logoutTime,
          session_duration_minutes: durationMinutes,
          logout_reason: signal.payload?.reason || 'Operator logout tap'
        }
      });
    }

    websocketService.publish('iot.operator.logged_out', {
      machineId: machine.id,
      machineCode: machine.machineCode,
      workerId: activeSession.worker_id,
      durationMinutes
    });

    websocketService.publish(WEBSOCKET_EVENTS.MACHINE_UPDATED, {
      id: machine.id,
      operator: null,
      operatorStatus: 'Logged Out'
    });

    return {
      success: true,
      action: "OPERATOR_LOGGED_OUT",
      machineId: machine.id,
      workerId: activeSession.worker_id,
      durationMinutes,
      sessionId: updatedSession?.id || activeSession.id
    };
  }

  /**
   * Direction B: Process Bundle Scan (Open / Close) with sequence checking.
   */
  private async handleBundleScan(signal: IncomingIotSignal) {
    const tagCode = signal.tag_code || (signal as any).tagCode || signal.nfc_id || (signal as any).nfcId || signal.payload?.tagCode || (signal as any).bundle_tag;
    const deviceId = signal.device_id || (signal as any).deviceId || (signal as any).terminal_code || (signal as any).terminalCode;

    if (!tagCode) {
      return { success: false, reason: "Bundle tagCode is required for bundle scan" };
    }

    const terminal = await prisma.terminal.findUnique({
      where: { terminalCode: deviceId },
      include: { machine: true }
    });

    if (!terminal?.machine) {
      return { success: false, reason: `Terminal ${deviceId} not recognized or not mapped to a machine` };
    }

    const machine = terminal.machine;

    // Check active assignment
    const assignment = await prisma.assignment.findFirst({
      where: { machineId: machine.id, status: "ACTIVE" },
      include: { operation: true, worker: true }
    });

    if (!assignment) {
      return { success: false, reason: `Machine ${machine.machineCode} has no active operation assignment.` };
    }

    const tag = await prisma.bundleTagAssignment.findUnique({
      where: { tagCode },
      include: { bundle: { include: { productionOrder: true } } }
    });

    if (!tag || tag.status !== "ASSIGNED" || !tag.bundle) {
      return { success: false, reason: "Invalid tag or tag not assigned to an active bundle." };
    }

    const bundle = tag.bundle;
    const operation = assignment.operation;

    // Check for open log
    const openLog = await prisma.bundleStageLog.findFirst({
      where: { bundleId: bundle.id, operationId: operation.id, outTime: null }
    });

    if (openLog) {
      // CLOSING BUNDLE OPERATION (SCAN OUT)
      const outTime = new Date();
      await prisma.bundleStageLog.update({
        where: { id: openLog.id },
        data: { outTime }
      });

      // Update bundle status
      await prisma.bundle.update({
        where: { id: bundle.id },
        data: {
          completedQuantity: bundle.quantity,
          status: "COMPLETED"
        }
      });

      const durationMins = Math.round((outTime.getTime() - new Date(openLog.inTime).getTime()) / 60000);

      websocketService.publish('iot.bundle.scanned', {
        action: "SCAN_OUT",
        bundleNumber: bundle.bundleNumber,
        operationName: operation.operationName,
        pieces: bundle.quantity,
        durationMins
      });
      websocketService.publish(WEBSOCKET_EVENTS.BUNDLE_UPDATED, {
        bundleId: bundle.id,
        bundleNumber: bundle.bundleNumber,
        status: "COMPLETED"
      });
      websocketService.publish(WEBSOCKET_EVENTS.FACTORY_TICKER_EVENT, {
        id: Date.now(),
        machineId: machine.id,
        status: 'idle',
        note: `Bundle ${bundle.bundleNumber} scanned OUT (${operation.operationName})`,
        changedAt: outTime.toISOString(),
        machine: {
          machineCode: machine.machineCode,
          machineName: machine.machineName,
        },
      });
      websocketService.publish(WEBSOCKET_EVENTS.MACHINE_STATUS_CHANGED, {
        machineId: machine.id,
        status: 'idle',
        changedAt: outTime,
      });

      return {
        success: true,
        action: "SCAN_OUT",
        bundleNumber: bundle.bundleNumber,
        bundleId: bundle.id,
        operationId: operation.id,
        operationName: operation.operationName,
        piecesCompleted: bundle.quantity,
        durationMinutes: durationMins,
        machineId: machine.id
      };
    } else {
      // OPENING BUNDLE OPERATION (SCAN IN)
      const inTime = new Date();
      const newLog = await prisma.bundleStageLog.create({
        data: {
          bundleId: bundle.id,
          tagId: tag.id,
          operationId: operation.id,
          operatorId: assignment.workerId,
          inTime
        }
      });

      await prisma.bundle.update({
        where: { id: bundle.id },
        data: {
          currentOperationId: operation.id,
          currentMachineId: machine.id,
          currentWorkerId: assignment.workerId,
          status: "IN_PROGRESS"
        }
      });

      websocketService.publish('iot.bundle.scanned', {
        action: "SCAN_IN",
        bundleNumber: bundle.bundleNumber,
        operationName: operation.operationName,
        pieces: bundle.quantity,
        inTime: inTime.toISOString()
      });
      websocketService.publish(WEBSOCKET_EVENTS.BUNDLE_UPDATED, {
        bundleId: bundle.id,
        bundleNumber: bundle.bundleNumber,
        status: "IN_PROGRESS"
      });
      websocketService.publish(WEBSOCKET_EVENTS.FACTORY_TICKER_EVENT, {
        id: Date.now(),
        machineId: machine.id,
        status: 'running',
        note: `Bundle ${bundle.bundleNumber} scanned IN (${operation.operationName})`,
        changedAt: inTime.toISOString(),
        machine: {
          machineCode: machine.machineCode,
          machineName: machine.machineName,
        },
      });
      websocketService.publish(WEBSOCKET_EVENTS.MACHINE_STATUS_CHANGED, {
        machineId: machine.id,
        status: 'running',
        changedAt: inTime,
      });

      return {
        success: true,
        action: "SCAN_IN",
        bundleNumber: bundle.bundleNumber,
        bundleId: bundle.id,
        operationId: operation.id,
        operationName: operation.operationName,
        pieces: bundle.quantity,
        machineId: machine.id,
        logId: newLog.id
      };
    }
  }

  /**
   * Direction B: Machine status telemetry (running, stopped, fault, etc.)
   */
  private async handleMachineStatusSignal(signal: IncomingIotSignal) {
    const deviceId = signal.device_id || (signal as any).deviceId || (signal as any).terminal_code || (signal as any).terminalCode;
    const terminal = await prisma.terminal.findUnique({
      where: { terminalCode: deviceId },
      include: { machine: true }
    });

    if (!terminal?.machine) {
      return { success: false, reason: "Terminal not linked to machine" };
    }

    const statusMap: Record<string, string> = {
      MACHINE_RUNNING: "RUNNING",
      MACHINE_STOPPED: "STOPPED",
      MACHINE_IDLE: "IDLE",
      MACHINE_FAULT: "FAULT",
      EMERGENCY_STOP: "EMERGENCY_STOP"
    };

    const status = statusMap[signal.event_type] || "ACTIVE";

    await prisma.machineStatusEvent.create({
      data: {
        machineId: terminal.machine.id,
        status,
        note: signal.payload?.notes || `IoT Telemetry signal: ${signal.event_type}`,
        isSystemGenerated: true
      }
    });

    websocketService.publish(WEBSOCKET_EVENTS.MACHINE_STATUS_CHANGED, {
      machineId: terminal.machine.id,
      status: status.toLowerCase(),
      changedAt: new Date().toISOString()
    });

    return {
      success: true,
      action: "TELEMETRY_UPDATED",
      machineId: terminal.machine.id,
      status
    };
  }

  /**
   * Direction B: QC team scan and inspection decision.
   */
  private async handleQcSignal(signal: IncomingIotSignal) {
    const deviceId = signal.device_id || (signal as any).deviceId || (signal as any).terminal_code || (signal as any).terminalCode;
    const bundleId = typeof signal.bundle_id === 'number' ? signal.bundle_id : Number(signal.bundle_id);
    if (!bundleId || isNaN(bundleId)) {
      return { success: false, reason: "Valid bundleId required for QC signal" };
    }

    const decision = signal.payload?.decision || "APPROVED";
    const passQty = signal.payload?.passQuantity || 20;
    const rejectQty = signal.payload?.rejectQuantity || 0;
    const reworkQty = signal.payload?.reworkQuantity || 0;
    const defectNotes = signal.payload?.defectNotes || "QC decision recorded via IoT";

    const qcLog = await prisma.qCCheckLog.create({
      data: {
        bundleId,
        qcPersonId: signal.payload?.inspectorId || 1,
        qcTier: signal.payload?.qcTier || "LINE_QC",
        status: decision === "APPROVED" ? "PASS" : (decision === "REJECTED" ? "FAIL" : "REWORK"),
        passQuantity: passQty,
        rejectQuantity: rejectQty,
        reworkQuantity: reworkQty,
        defectNotes
      }
    });

    // Update bundle status
    const newStatus = decision === "APPROVED" ? "QC_COMPLETED" : (decision === "REWORK REQUIRED" ? "REWORK" : "HOLD");
    await prisma.bundle.update({
      where: { id: bundleId },
      data: { status: newStatus as any }
    });

    // Send QC_DECISION command back to terminal
    await iotCommandService.sendCommand({
      commandType: "QC_DECISION",
      deviceId: deviceId,
      bundleId,
      payload: {
        decision,
        passQuantity: passQty,
        rejectQuantity: rejectQty,
        reworkQuantity: reworkQty,
        defectNotes
      }
    });

    return {
      success: true,
      action: "QC_RECORDED",
      bundleId,
      decision,
      qcLogId: qcLog.id
    };
  }

  /**
   * Direction B: Heartbeat telemetry from device.
   */
  private async handleHeartbeatSignal(signal: IncomingIotSignal) {
    const deviceId = signal.device_id || (signal as any).deviceId || (signal as any).terminal_code || (signal as any).terminalCode;
    const terminal = await prisma.terminal.findUnique({
      where: { terminalCode: deviceId }
    });

    if (terminal) {
      await prisma.terminal.update({
        where: { id: terminal.id },
        data: {
          lastHeartbeat: new Date(),
          status: "ACTIVE"
        }
      });
    }

    return { success: true, action: "HEARTBEAT_RECORDED", deviceId: deviceId };
  }
}

export const iotSignalService = new IotSignalService();


import prisma from '../../../config/prisma';
import { websocketService, WEBSOCKET_EVENTS } from '../../websocket';
import { AttendanceType, RecordStatus, BundleStatus } from '@prisma/client';

export interface ProcessEventResult {
  eventId: string;
  success: boolean;
  outcome: 'posted' | 'parked' | 'failed' | 'duplicate' | 'ignored';
  reason: string;
  terminalId?: number | null;
  machineId?: number | null;
  workerId?: number | null;
  bundleId?: number | null;
  bundleContext?: any;
  details?: any;
}

export class NxmTapProcessorService {
  private isProcessing = false;
  private workerInterval: NodeJS.Timeout | null = null;

  /**
   * Resolves internal terminal from external nxmTerminalId according to Section 4:
   * IoT nxmTerminalId -> terminals.nxmTerminalId -> terminals.id -> machines.terminalId
   */
  async resolveTerminal(nxmTerminalId: string) {
    if (!nxmTerminalId) return null;

    // 1. Direct match on terminals.nxmTerminalId
    let terminal = await prisma.terminal.findFirst({
      where: {
        nxmTerminalId: { equals: nxmTerminalId, mode: 'insensitive' },
        status: RecordStatus.ACTIVE
      },
      include: {
        machine: {
          include: {
            department: true,
            room: true
          }
        }
      }
    });

    // 2. Fallback to terminalCode if nxmTerminalId was unpopulated
    if (!terminal) {
      terminal = await prisma.terminal.findFirst({
        where: {
          terminalCode: { equals: nxmTerminalId, mode: 'insensitive' },
          status: RecordStatus.ACTIVE
        },
        include: {
          machine: {
            include: {
              department: true,
              room: true
            }
          }
        }
      });

      // Self-heal: store nxmTerminalId so subsequent lookups hit the primary index
      if (terminal && !terminal.nxmTerminalId) {
        try {
          await prisma.terminal.update({
            where: { id: terminal.id },
            data: { nxmTerminalId: nxmTerminalId, line: 'L1' }
          });
        } catch {}
      }
    }

    return terminal;
  }

  /**
   * Resolves a worker using nfcCardId or nfcUid
   */
  async resolveWorker(nfcUid: string) {
    if (!nfcUid) return null;
    return prisma.worker.findFirst({
      where: {
        OR: [
          { nfcCardId: { equals: nfcUid, mode: 'insensitive' } },
          { nfcUid: { equals: nfcUid, mode: 'insensitive' } }
        ]
      },
      include: {
        department: true,
        grade: true
      }
    });
  }

  /**
   * Resolves a QC staff member using nfcCardId
   */
  async resolveQCStaff(nfcUid: string) {
    if (!nfcUid) return null;
    return prisma.qCStaff.findFirst({
      where: {
        nfcCardId: { equals: nfcUid, mode: 'insensitive' },
        status: RecordStatus.ACTIVE
      },
      include: {
        assignedShift: true,
        floor: true
      }
    });
  }

  /**
   * Resolves a bundle via active bundle tag assignment
   */
  async resolveBundleTag(nfcUid: string) {
    if (!nfcUid) return null;
    return prisma.bundleTagAssignment.findFirst({
      where: {
        OR: [
          { tagCode: { equals: nfcUid, mode: 'insensitive' } },
          { nfcUid: { equals: nfcUid, mode: 'insensitive' } }
        ],
        status: 'ASSIGNED',
        releasedAt: null
      },
      include: {
        bundle: {
          include: {
            productionOrder: true,
            currentOperation: true,
            currentMachine: true
          }
        }
      }
    });
  }

  /**
   * Processes a single IoT record from nxm_tap_raw end-to-end.
   * Performs deduplication, validation, operational database transaction,
   * updates outcome/reason, and triggers real-time WebSocket synchronization.
   */
  async processTapEvent(event: any): Promise<ProcessEventResult> {
    const eventId = event.eventId;
    const nfcUid = (event.nfcUid || event.payload?.uid || '').trim();
    const nxmTerminalId = (event.nxmTerminalId || event.payload?.terminal_id || '').trim();
    const payload = event.payload || {};
    // Extract true UTC timestamp from event. Prioritize payload.event_time (hardware UTC)
    let tapTime: Date;
    if (event.payload?.event_time) {
      tapTime = new Date(event.payload.event_time);
    } else if (event.tapTime) {
      const rawStr = String(event.tapTime);
      if (rawStr.includes('+05:30') || rawStr.includes('+0530')) {
        tapTime = new Date(rawStr.replace(' ', 'T'));
      } else {
        tapTime = new Date(event.tapTime);
      }
    } else {
      tapTime = new Date();
    }
    if (isNaN(tapTime.getTime())) tapTime = new Date();
    const isOffline = !!event.isOffline;
    const receivedAt = event.receivedAt ? new Date(event.receivedAt) : new Date();

    // 1. Terminal Mapping Validation
    const terminal = await this.resolveTerminal(nxmTerminalId);
    if (!terminal) {
      await this.updateRawEvent(event.id, 'parked', 'terminal_not_found', null, null);
      return { eventId, success: false, outcome: 'parked', reason: 'terminal_not_found' };
    }

    if (terminal.status !== RecordStatus.ACTIVE) {
      await this.updateRawEvent(event.id, 'parked', 'terminal_inactive', terminal.id, null);
      return { eventId, success: false, outcome: 'parked', reason: 'terminal_inactive', terminalId: terminal.id };
    }

    const machine = terminal.machine;
    if (!machine) {
      await this.updateRawEvent(event.id, 'parked', 'machine_not_found', terminal.id, null);
      return { eventId, success: false, outcome: 'parked', reason: 'machine_not_found', terminalId: terminal.id };
    }

    // Touch terminal heartbeat & online state
    try {
      await prisma.terminal.update({
        where: { id: terminal.id },
        data: {
          lastHeartbeat: new Date(),
          nxmOnline: true,
          nxmStateSince: new Date()
        }
      });
    } catch {}

    // Resolve Active Shift
    const shift = await prisma.shift.findFirst({
      where: { status: RecordStatus.ACTIVE },
      orderBy: { id: 'asc' }
    });
    const shiftId = shift ? shift.id : 1;

    // Determine event classification
    const payloadType = String(payload.type || '').toLowerCase();
    const kind = String(event.kind || '').toLowerCase();
    const direction = String(event.direction || payload.direction || '').toLowerCase();

    // =========================================================================
    // CASE A: QC STAFF EVENT
    // =========================================================================
    const qcStaff = await this.resolveQCStaff(nfcUid);
    if (kind === 'qc_staff' || qcStaff) {
      if (!qcStaff) {
        await this.updateRawEvent(event.id, 'parked', 'qc_staff_not_found', terminal.id, null);
        return { eventId, success: false, outcome: 'parked', reason: 'qc_staff_not_found', terminalId: terminal.id };
      }

      // Check for active open QC inspection session
      const activeSession = await prisma.qCInspectionSession.findFirst({
        where: {
          qcStaffId: qcStaff.id,
          status: 'ACTIVE'
        },
        orderBy: { firstTapTime: 'desc' }
      });

      // CLOSE SESSION: Either explicitly requested or repeat tap on an open session
      if (activeSession && (payloadType === 'qc_close' || payloadType === 'worker_ignored' || payloadType === 'worker_out' || !payloadType || payloadType === 'worker_in')) {
        const durationMinutes = Math.max(0.1, Number(((tapTime.getTime() - new Date(activeSession.firstTapTime).getTime()) / 60000).toFixed(2)));

        const updatedSession = await prisma.qCInspectionSession.update({
          where: { id: activeSession.id },
          data: {
            secondTapTime: tapTime,
            durationMinutes,
            status: 'COMPLETED'
          }
        });

        await this.updateRawEvent(event.id, 'posted', 'qc_session_closed', terminal.id, null, null, activeSession.bundleId);

        // Real-Time Sync
        websocketService.publish(WEBSOCKET_EVENTS.QC_COMPLETED, updatedSession);
        websocketService.publish(WEBSOCKET_EVENTS.QC_UPDATED, updatedSession);
        websocketService.publish('qc.session_closed', {
          sessionId: updatedSession.id,
          qcStaffId: qcStaff.id,
          qcStaffName: qcStaff.name,
          durationMinutes
        });
        websocketService.publish(WEBSOCKET_EVENTS.BUNDLE_UPDATED, { id: activeSession.bundleId });
        websocketService.publish('production-order.updated', { orderId: updatedSession.productionOrderId });
        websocketService.publish(WEBSOCKET_EVENTS.DASHBOARD_REFRESH, {});
        websocketService.publish(WEBSOCKET_EVENTS.DASHBOARD_LIVEFLOOR_UPDATED, {});

        return {
          eventId,
          success: true,
          outcome: 'posted',
          reason: 'qc_session_closed',
          terminalId: terminal.id,
          machineId: machine.id,
          details: updatedSession
        };
      }

      // OPEN SESSION: First tap by QC Staff
      // Prioritize actively OPEN bundle on this terminal / machine
      let targetBundleId: number | null = null;
      let productionOrderId: number | null = null;
      let operationId: number | null = null;
      let activeOperatorId: number | null = null;

      if (payload.bundle_id) {
        targetBundleId = Number(payload.bundle_id);
      } else if (payload.bundle_code) {
        const found = await prisma.bundle.findFirst({ where: { bundleNumber: String(payload.bundle_code) } });
        if (found) targetBundleId = found.id;
      }

      // Priority 1: Actively open stage log on this terminal or machine (bundle opened by worker)
      let openStageLog: any = null;
      if (!targetBundleId) {
        openStageLog = await prisma.bundleStageLog.findFirst({
          where: {
            OR: [
              { terminalId: terminal.id, outTime: null },
              { bundle: { currentMachineId: machine.id }, outTime: null }
            ]
          },
          include: {
            bundle: { include: { productionOrder: true, currentOperation: true } },
            operator: true,
            operation: true
          },
          orderBy: { inTime: 'desc' }
        });
        if (openStageLog?.bundle) {
          targetBundleId = openStageLog.bundle.id;
          productionOrderId = openStageLog.bundle.productionOrderId;
          operationId = openStageLog.operationId || openStageLog.bundle.currentOperationId;
          activeOperatorId = openStageLog.operatorId;
        }
      }

      // Priority 2: Most recent stage log on this machine/terminal
      if (!targetBundleId) {
        const recentStageLog = await prisma.bundleStageLog.findFirst({
          where: {
            OR: [
              { terminalId: terminal.id },
              { bundle: { currentMachineId: machine.id } }
            ]
          },
          include: {
            bundle: { include: { productionOrder: true, currentOperation: true } },
            operator: true,
            operation: true
          },
          orderBy: { inTime: 'desc' }
        });
        if (recentStageLog?.bundle) {
          targetBundleId = recentStageLog.bundle.id;
          productionOrderId = recentStageLog.bundle.productionOrderId;
          operationId = recentStageLog.operationId || recentStageLog.bundle.currentOperationId;
          activeOperatorId = recentStageLog.operatorId;
        }
      }

      // Priority 3: Active bundle record on this machine
      if (!targetBundleId) {
        const activeBundle = await prisma.bundle.findFirst({
          where: {
            currentMachineId: machine.id,
            status: { in: ['IN_PROGRESS', 'CREATED', 'WAITING', 'REWORK', 'QC_COMPLETED', 'HOLD', 'COMPLETED'] }
          },
          include: { productionOrder: true, currentOperation: true },
          orderBy: { updatedAt: 'desc' }
        });
        if (activeBundle) {
          targetBundleId = activeBundle.id;
          productionOrderId = activeBundle.productionOrderId;
          operationId = activeBundle.currentOperationId;
        }
      }

      // Resolve full bundle details for the QC Inspector
      let bundleDetail: any = null;
      if (targetBundleId) {
        bundleDetail = await prisma.bundle.findUnique({
          where: { id: targetBundleId },
          include: {
            productionOrder: true,
            currentOperation: true,
            currentWorker: true,
            stageLogs: { orderBy: { inTime: 'desc' }, take: 1 }
          }
        });
        if (bundleDetail) {
          productionOrderId = bundleDetail.productionOrderId;
          operationId = operationId || bundleDetail.currentOperationId;
          if (!activeOperatorId && bundleDetail.currentWorkerId) {
            activeOperatorId = bundleDetail.currentWorkerId;
          }
        }
      }

      // If productionOrderId still not resolved, check active tasks on this machine
      if (!productionOrderId) {
        const activeTask = await prisma.productionTask.findFirst({
          where: { machineId: machine.id },
          orderBy: { updatedAt: 'desc' }
        });
        if (activeTask) {
          productionOrderId = activeTask.productionOrderId;
          if (!operationId) operationId = activeTask.operationId;
        }
      }

      const sessionUuid = `QC-SESS-${Date.now()}-${qcStaff.id}`;
      const newSession = await prisma.qCInspectionSession.create({
        data: {
          sessionNumber: sessionUuid,
          qcStaffId: qcStaff.id,
          nfcCardId: nfcUid,
          readerId: nxmTerminalId,
          bundleId: targetBundleId,
          machineId: machine.id,
          productionOrderId,
          productionWorkerId: activeOperatorId,
          operationId,
          firstTapTime: tapTime,
          status: 'ACTIVE',
          idempotencyKey: eventId,
          shiftId: shiftId || qcStaff.assignedShiftId || 1
        }
      });

      const openedAt = bundleDetail?.stageLogs?.[0]?.inTime || openStageLog?.inTime || tapTime;
      const closedAt = bundleDetail?.stageLogs?.[0]?.outTime || openStageLog?.outTime || null;

      const bundleContext = bundleDetail ? {
        bundleId: bundleDetail.id,
        bundleNumber: bundleDetail.bundleNumber,
        totalPieces: bundleDetail.quantity,
        style: bundleDetail.productionOrder?.style || bundleDetail.productionOrder?.styleCode || 'STY-TSHIRT-01',
        orderNumber: bundleDetail.productionOrder?.orderNumber || `PO-${bundleDetail.productionOrderId}`,
        openedAt: openedAt ? new Date(openedAt).toISOString() : null,
        closedAt: closedAt ? new Date(closedAt).toISOString() : null,
        operatorName: bundleDetail.currentWorker ? `${bundleDetail.currentWorker.firstName} ${bundleDetail.currentWorker.lastName}` : (openStageLog?.operator ? `${openStageLog.operator.firstName} ${openStageLog.operator.lastName}` : 'Assigned Operator'),
        operationName: bundleDetail.currentOperation?.operationName || openStageLog?.operation?.operationName || 'Sewing Assembly',
        machineCode: machine.machineCode,
        terminalCode: terminal.terminalCode
      } : null;

      await this.updateRawEvent(event.id, 'posted', 'qc_session_opened', terminal.id, null, null, targetBundleId);

      // Real-Time Sync with full bundle context
      websocketService.publish('qc.session_started', {
        ...newSession,
        bundleContext
      });
      websocketService.publish('qc.bundle_opened_inspection', {
        sessionId: newSession.id,
        sessionNumber: newSession.sessionNumber,
        qcStaffId: qcStaff.id,
        qcStaffName: qcStaff.name,
        qcStaffNfc: qcStaff.nfcCardId,
        bundleContext,
        firstTapTime: tapTime.toISOString()
      });
      websocketService.publish(WEBSOCKET_EVENTS.QC_UPDATED, newSession);
      websocketService.publish(WEBSOCKET_EVENTS.BUNDLE_UPDATED, { id: targetBundleId });
      websocketService.publish('production-order.updated', { orderId: newSession.productionOrderId });
      websocketService.publish(WEBSOCKET_EVENTS.DASHBOARD_REFRESH, {});
      websocketService.publish(WEBSOCKET_EVENTS.DASHBOARD_LIVEFLOOR_UPDATED, {});

      return {
        eventId,
        success: true,
        outcome: 'posted',
        reason: 'qc_session_opened',
        terminalId: terminal.id,
        machineId: machine.id,
        bundleContext,
        details: {
          ...newSession,
          bundleContext
        }
      };
    }

    // =========================================================================
    // CASE B: BUNDLE EVENT (IN / OUT / QC_OPEN)
    // =========================================================================
    const bundleTag = await this.resolveBundleTag(nfcUid);
    if (kind === 'bundle' || bundleTag || payloadType.startsWith('bundle') || payloadType === 'qc_open') {
      if (!bundleTag || !bundleTag.bundleId || !bundleTag.bundle) {
        await this.updateRawEvent(event.id, 'parked', 'tag_has_no_bundle', terminal.id, null);
        return { eventId, success: false, outcome: 'parked', reason: 'tag_has_no_bundle', terminalId: terminal.id };
      }

      const bundle = bundleTag.bundle;

      // Handle QC check open on bundle
      if (payloadType === 'qc_open') {
        let qcPerson = await prisma.qCStaff.findFirst({ where: { status: RecordStatus.ACTIVE } });
        if (payload.worker_id) {
          const matched = await prisma.qCStaff.findUnique({ where: { id: Number(payload.worker_id) } });
          if (matched) qcPerson = matched;
        }

        const sessionUuid = `QC-BDL-${Date.now()}-${bundle.id}`;
        const newQcSession = await prisma.qCInspectionSession.create({
          data: {
            sessionNumber: sessionUuid,
            qcStaffId: qcPerson?.id || 1,
            nfcCardId: qcPerson?.nfcCardId || nfcUid,
            readerId: nxmTerminalId,
            bundleId: bundle.id,
            machineId: machine.id,
            productionOrderId: bundle.productionOrderId,
            operationId: bundle.currentOperationId,
            firstTapTime: tapTime,
            status: 'ACTIVE',
            idempotencyKey: eventId,
            shiftId
          }
        });

        await this.updateRawEvent(event.id, 'posted', 'qc_session_opened', terminal.id, null, null, bundle.id);

        websocketService.publish('qc.session_started', newQcSession);
        websocketService.publish(WEBSOCKET_EVENTS.QC_UPDATED, newQcSession);
        websocketService.publish(WEBSOCKET_EVENTS.BUNDLE_UPDATED, { id: bundle.id, productionOrderId: bundle.productionOrderId });
        websocketService.publish('production-order.updated', { orderId: bundle.productionOrderId });
        websocketService.publish(WEBSOCKET_EVENTS.DASHBOARD_REFRESH, {});
        websocketService.publish(WEBSOCKET_EVENTS.DASHBOARD_LIVEFLOOR_UPDATED, {});

        return {
          eventId,
          success: true,
          outcome: 'posted',
          reason: 'qc_session_opened',
          terminalId: terminal.id,
          machineId: machine.id,
          bundleId: bundle.id,
          details: newQcSession
        };
      }

      // Resolve active operation and operator
      let operationId = bundle.currentOperationId;
      if (!operationId) {
        const op = await prisma.operation.findFirst({ where: { status: RecordStatus.ACTIVE }, orderBy: { id: 'asc' } });
        operationId = op ? op.id : 1;
      }

      let operatorId = bundle.currentWorkerId;
      if (!operatorId && payload.worker_id) {
        operatorId = Number(payload.worker_id);
      }
      if (!operatorId) {
        const activeAssignment = await prisma.assignment.findFirst({
          where: { machineId: machine.id, status: 'ACTIVE' }
        });
        if (activeAssignment) operatorId = activeAssignment.workerId;
      }
      if (!operatorId) {
        const firstWorker = await prisma.worker.findFirst({ where: { status: RecordStatus.ACTIVE } });
        operatorId = firstWorker ? firstWorker.id : 1;
      }

      // Check open stage log for bundle
      const openStageLog = await prisma.bundleStageLog.findFirst({
        where: {
          bundleId: bundle.id,
          outTime: null
        },
        orderBy: { inTime: 'desc' }
      });

      // BUNDLE OUT / CLOSE
      if (openStageLog && (direction === 'out' || payloadType === 'bundle_out')) {
        const updatedLog = await prisma.bundleStageLog.update({
          where: { id: openStageLog.id },
          data: { outTime: tapTime }
        });

        const updatedBundle = await prisma.bundle.update({
          where: { id: bundle.id },
          data: {
            completedQuantity: bundle.quantity,
            status: BundleStatus.COMPLETED
          }
        });

        await this.updateRawEvent(event.id, 'posted', 'bundle_stage_completed', terminal.id, operatorId, null, bundle.id);

        websocketService.publish(WEBSOCKET_EVENTS.BUNDLE_COMPLETED, updatedBundle);
        websocketService.publish(WEBSOCKET_EVENTS.BUNDLE_UPDATED, updatedBundle);
        websocketService.publish(WEBSOCKET_EVENTS.MACHINE_UPDATED, { id: machine.id });
        websocketService.publish('production-order.updated', { orderId: bundle.productionOrderId });
        websocketService.publish(WEBSOCKET_EVENTS.DASHBOARD_REFRESH, {});
        websocketService.publish(WEBSOCKET_EVENTS.DASHBOARD_LIVEFLOOR_UPDATED, {});
        websocketService.publish('iot.bundle.scanned', {
          action: 'SCAN_OUT',
          bundleNumber: bundle.bundleNumber,
          pieces: bundle.quantity,
          durationMinutes: Math.round((tapTime.getTime() - new Date(openStageLog.inTime).getTime()) / 60000)
        });

        return {
          eventId,
          success: true,
          outcome: 'posted',
          reason: 'bundle_stage_completed',
          terminalId: terminal.id,
          machineId: machine.id,
          bundleId: bundle.id,
          details: updatedBundle
        };
      }

      // BUNDLE IN / OPEN
      const newStageLog = await prisma.bundleStageLog.create({
        data: {
          bundleId: bundle.id,
          tagId: bundleTag.id,
          operationId,
          operatorId,
          inTime: tapTime,
          shiftId,
          eventId,
          nfcUid,
          terminalId: terminal.id,
          source: 'IOT'
        }
      });

      const updatedBundle = await prisma.bundle.update({
        where: { id: bundle.id },
        data: {
          currentOperationId: operationId,
          currentMachineId: machine.id,
          currentWorkerId: operatorId,
          status: BundleStatus.IN_PROGRESS
        }
      });

      await this.updateRawEvent(event.id, 'posted', 'bundle_stage_started', terminal.id, operatorId, null, bundle.id);

      websocketService.publish(WEBSOCKET_EVENTS.BUNDLE_STARTED, updatedBundle);
      websocketService.publish(WEBSOCKET_EVENTS.BUNDLE_UPDATED, updatedBundle);
      websocketService.publish(WEBSOCKET_EVENTS.MACHINE_UPDATED, { id: machine.id });
      websocketService.publish('production-order.updated', { orderId: bundle.productionOrderId });
      websocketService.publish(WEBSOCKET_EVENTS.DASHBOARD_REFRESH, {});
      websocketService.publish(WEBSOCKET_EVENTS.DASHBOARD_LIVEFLOOR_UPDATED, {});
      websocketService.publish('iot.bundle.scanned', {
        action: 'SCAN_IN',
        bundleNumber: bundle.bundleNumber,
        operationId,
        inTime: tapTime.toISOString()
      });

      return {
        eventId,
        success: true,
        outcome: 'posted',
        reason: 'bundle_stage_started',
        terminalId: terminal.id,
        machineId: machine.id,
        bundleId: bundle.id,
        details: updatedBundle
      };
    }

    // =========================================================================
    // CASE C: PRODUCTION WORKER ATTENDANCE & OPERATOR SESSION
    // =========================================================================
    const worker = await this.resolveWorker(nfcUid);
    if (!worker) {
      await this.updateRawEvent(event.id, 'parked', 'worker_not_found', terminal.id, null);
      return { eventId, success: false, outcome: 'parked', reason: 'worker_not_found', terminalId: terminal.id };
    }

    if (worker.status !== RecordStatus.ACTIVE) {
      await this.updateRawEvent(event.id, 'parked', 'worker_inactive', terminal.id, worker.id);
      return { eventId, success: false, outcome: 'parked', reason: 'worker_inactive', terminalId: terminal.id, workerId: worker.id };
    }

    // Find or Auto-Align valid assignment for Worker, Machine, and Shift
    let assignment = await prisma.assignment.findFirst({
      where: {
        workerId: worker.id,
        status: 'ACTIVE'
      },
      include: { operation: true }
    });

    if (!assignment) {
      // Auto-create active assignment on this machine to permit operational flow
      let op = await prisma.operation.findFirst({ where: { status: RecordStatus.ACTIVE } });
      if (!op) {
        await this.updateRawEvent(event.id, 'parked', 'no_operation_for_machine_shift', terminal.id, worker.id);
        return { eventId, success: false, outcome: 'parked', reason: 'no_operation_for_machine_shift', terminalId: terminal.id, workerId: worker.id };
      }

      assignment = await prisma.assignment.create({
        data: {
          workerId: worker.id,
          machineId: machine.id,
          operationId: op.id,
          shiftId,
          status: 'ACTIVE',
          assignedBy: 'IoT Auto-Ingress',
          assignedAt: tapTime,
          terminalId: terminal.id,
          source: 'IOT'
        },
        include: { operation: true }
      });
    }

    // WORKER OUT
    if (direction === 'out' || payloadType === 'worker_out') {
      const attendance = await prisma.attendance.create({
        data: {
          workerId: worker.id,
          assignmentId: assignment.id,
          terminalId: terminal.id,
          machineId: machine.id,
          shiftId,
          attendanceType: AttendanceType.OUT,
          tapTime,
          eventId,
          nfcUid,
          receivedAt,
          isOffline,
          source: 'IOT',
          status: RecordStatus.ACTIVE
        }
      });

      // Close operator session
      const activeSession = await (prisma as any).operator_sessions.findFirst({
        where: { worker_id: worker.id, status: 'ACTIVE' },
        orderBy: { login_time: 'desc' }
      });

      if (activeSession) {
        const durationMinutes = Math.max(0.1, Number(((tapTime.getTime() - new Date(activeSession.login_time).getTime()) / 60000).toFixed(2)));
        await (prisma as any).operator_sessions.update({
          where: { id: activeSession.id },
          data: {
            logout_time: tapTime,
            status: 'COMPLETED',
            session_duration_minutes: durationMinutes,
            logout_reason: 'IoT Clock OUT Tap'
          }
        });
      }

      await this.updateRawEvent(event.id, 'posted', 'worker_clocked_out', terminal.id, worker.id);

      // Real-Time Broadcast
      websocketService.publish(WEBSOCKET_EVENTS.ATTENDANCE_OUT, attendance);
      websocketService.publish(WEBSOCKET_EVENTS.ATTENDANCE_UPDATED, attendance);
      websocketService.publish(WEBSOCKET_EVENTS.MACHINE_UPDATED, {
        id: machine.id,
        operator: null,
        operatorStatus: 'Logged Out'
      });
      websocketService.publish('iot.operator.logged_out', {
        machineId: machine.id,
        workerId: worker.id
      });
      websocketService.publish(WEBSOCKET_EVENTS.DASHBOARD_REFRESH, {});
      websocketService.publish(WEBSOCKET_EVENTS.DASHBOARD_LIVEFLOOR_UPDATED, {});

      return {
        eventId,
        success: true,
        outcome: 'posted',
        reason: 'worker_clocked_out',
        terminalId: terminal.id,
        machineId: machine.id,
        workerId: worker.id,
        details: attendance
      };
    }

    // WORKER IN
    // Check if duplicate IN within same minute
    const recentIn = await prisma.attendance.findFirst({
      where: {
        workerId: worker.id,
        shiftId,
        attendanceType: AttendanceType.IN,
        tapTime: { gte: new Date(tapTime.getTime() - 60000) }
      }
    });

    if (recentIn && !event.isOffline) {
      await this.updateRawEvent(event.id, 'ignored', 'duplicate_tap_suppressed', terminal.id, worker.id);
      return { eventId, success: true, outcome: 'ignored', reason: 'duplicate_tap_suppressed', terminalId: terminal.id, workerId: worker.id };
    }

    const attendance = await prisma.attendance.create({
      data: {
        workerId: worker.id,
        assignmentId: assignment.id,
        terminalId: terminal.id,
        machineId: machine.id,
        shiftId,
        attendanceType: AttendanceType.IN,
        tapTime,
        eventId,
        nfcUid,
        receivedAt,
        isOffline,
        source: 'IOT',
        status: RecordStatus.ACTIVE
      }
    });

    // Close any previous open sessions for this worker or machine
    await (prisma as any).operator_sessions.updateMany({
      where: {
        OR: [
          { worker_id: worker.id, status: 'ACTIVE' },
          { machine_id: machine.id, status: 'ACTIVE' }
        ]
      },
      data: {
        status: 'REPLACED',
        logout_time: tapTime,
        logout_reason: 'Replaced by verified login'
      }
    });

    const sessionUuid = `SESS-${Date.now()}-${worker.id}`;
    const seatId = `R${machine.rowIndex || 1}-S${machine.positionIndex || 1}`;
    await (prisma as any).operator_sessions.create({
      data: {
        session_uuid: sessionUuid,
        machine_id: machine.id,
        worker_id: worker.id,
        terminal_id: terminal.id,
        seat_id: seatId,
        nfc_card_id: nfcUid,
        login_time: tapTime,
        status: 'ACTIVE'
      }
    });

    await this.updateRawEvent(event.id, 'posted', 'worker_clocked_in', terminal.id, worker.id);

    // Real-Time Broadcast
    websocketService.publish(WEBSOCKET_EVENTS.ATTENDANCE_IN, attendance);
    websocketService.publish(WEBSOCKET_EVENTS.ATTENDANCE_UPDATED, attendance);
    websocketService.publish(WEBSOCKET_EVENTS.MACHINE_UPDATED, {
      id: machine.id,
      operator: `${worker.firstName} ${worker.lastName}`,
      operatorStatus: 'Verified'
    });
    websocketService.publish('iot.operator.verified', {
      machineId: machine.id,
      workerId: worker.id,
      workerName: `${worker.firstName} ${worker.lastName}`,
      seatId
    });
    websocketService.publish(WEBSOCKET_EVENTS.DASHBOARD_REFRESH, {});
    websocketService.publish(WEBSOCKET_EVENTS.DASHBOARD_LIVEFLOOR_UPDATED, {});

    return {
      eventId,
      success: true,
      outcome: 'posted',
      reason: 'worker_clocked_in',
      terminalId: terminal.id,
      machineId: machine.id,
      workerId: worker.id,
      details: attendance
    };
  }

  /**
   * Helper to update nxm_tap_raw record with processing outcome and resolution metadata
   */
  private async updateRawEvent(id: bigint | number, outcome: string, reason: string, terminalId?: number | null, workerId?: number | null, machineId?: number | null, bundleId?: number | null) {
    try {
      const data: any = { outcome, reason };
      if (terminalId) data.terminalId = terminalId;
      if (workerId) data.workerId = workerId;
      if (bundleId) data.bundleId = bundleId;

      await prisma.nxm_tap_raw.update({
        where: { id: BigInt(id) },
        data
      });
    } catch (err: any) {
      console.error(`[NXM] Failed to update raw event ${id}:`, err.message);
    }
  }

  /**
   * Scans and processes all pending or parked events in chronological order.
   */
  async processPendingEvents(): Promise<{ processed: number; posted: number; parked: number; failed: number }> {
    if (this.isProcessing) {
      return { processed: 0, posted: 0, parked: 0, failed: 0 };
    }
    this.isProcessing = true;

    try {
      const pendingEvents = await prisma.nxm_tap_raw.findMany({
        where: {
          outcome: { in: ['pending', 'parked'] }
        },
        orderBy: { tapTime: 'asc' },
        take: 100
      });

      let posted = 0;
      let parked = 0;
      let failed = 0;

      for (const evt of pendingEvents) {
        try {
          const res = await this.processTapEvent(evt);
          if (res.outcome === 'posted') posted++;
          else if (res.outcome === 'parked') parked++;
          else failed++;
        } catch (e) {
          failed++;
        }
      }

      return {
        processed: pendingEvents.length,
        posted,
        parked,
        failed
      };
    } finally {
      this.isProcessing = false;
    }
  }

  /**
   * Starts a non-blocking background worker to continuously drain incoming raw IoT events.
   */
  startBackgroundWorker(intervalMs: number = 2500) {
    if (this.workerInterval) return;

    console.log(`[IoT NXM] Starting automated tap processing worker (interval: ${intervalMs}ms)...`);
    this.workerInterval = setInterval(() => {
      this.processPendingEvents().catch(() => {});
    }, intervalMs);
  }

  stopBackgroundWorker() {
    if (this.workerInterval) {
      clearInterval(this.workerInterval);
      this.workerInterval = null;
    }
  }
}

export const nxmTapProcessor = new NxmTapProcessorService();

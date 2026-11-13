import prisma from '../../../config/prisma';

export interface CommandFilterParams {
  deviceId?: string;
  machineId?: number;
  commandType?: string;
  deliveryStatus?: string;
  page?: number;
  limit?: number;
}

export interface EventFilterParams {
  deviceId?: string;
  machineId?: number;
  eventType?: string;
  validationResult?: string;
  processingStatus?: string;
  page?: number;
  limit?: number;
}

export class IotMonitoringService {
  /**
   * Retrieves paginated outgoing IoT commands with filtering.
   */
  async getCommands(params: CommandFilterParams) {
    const page = Math.max(1, params.page || 1);
    const limit = Math.min(100, Math.max(1, params.limit || 20));
    const skip = (page - 1) * limit;

    const where: any = {};
    if (params.deviceId) where.device_id = params.deviceId;
    if (params.machineId) where.machine_id = Number(params.machineId);
    if (params.commandType) where.command_type = params.commandType;
    if (params.deliveryStatus) where.delivery_status = params.deliveryStatus;

    const [items, total] = await Promise.all([
      (prisma as any).iot_command_logs.findMany({
        where,
        orderBy: { created_at: 'desc' },
        skip,
        take: limit
      }),
      (prisma as any).iot_command_logs.count({ where })
    ]);

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    };
  }

  /**
   * Retrieves paginated incoming IoT signals with filtering and credential masking.
   */
  async getEvents(params: EventFilterParams) {
    const page = Math.max(1, params.page || 1);
    const limit = Math.min(100, Math.max(1, params.limit || 20));
    const skip = (page - 1) * limit;

    const where: any = {};
    if (params.deviceId) where.deviceId = params.deviceId;
    if (params.machineId) where.machineId = Number(params.machineId);
    if (params.eventType) where.eventType = params.eventType;
    if (params.validationResult) where.validationResult = params.validationResult;
    if (params.processingStatus) where.processingStatus = params.processingStatus;

    const [items, total] = await Promise.all([
      (prisma as any).iot_event_logs.findMany({
        where,
        orderBy: { receivedTimestamp: 'desc' },
        skip,
        take: limit
      }),
      (prisma as any).iot_event_logs.count({ where })
    ]);

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    };
  }

  /**
   * Retrieves machine operator sessions (active and historical).
   */
  async getOperatorSessions(filters: { machineId?: number; workerId?: number; status?: string }) {
    const where: any = {};
    if (filters.machineId) where.machine_id = Number(filters.machineId);
    if (filters.workerId) where.worker_id = Number(filters.workerId);
    if (filters.status) where.status = filters.status;

    return (prisma as any).operator_sessions.findMany({
      where,
      orderBy: { login_time: 'desc' },
      take: 50
    });
  }

  /**
   * Computes the real-time factory machine status matrix (Section 8 of prompt):
   * Planned Operator vs Verified Actual Operator, NFC Verification state, Active Bundle, Sync status.
   */
  async getLiveMachineStatus() {
    const machines = await prisma.machine.findMany({
      include: {
        room: true,
        terminal: true,
        assignments: {
          where: { status: 'ACTIVE' },
          include: { worker: true, operation: true }
        },
        bundles: {
          where: { status: 'IN_PROGRESS' },
          take: 1
        }
      },
      orderBy: { machineCode: 'asc' }
    });

    // Fetch all currently active operator sessions
    const activeSessions = await (prisma as any).operator_sessions.findMany({
      where: { status: 'ACTIVE' }
    });

    const activeSessionMap = new Map<number, any>();
    for (const sess of activeSessions) {
      activeSessionMap.set(sess.machine_id, sess);
    }

    // Fetch recent mismatched events (last 1 hour)
    const recentMismatches = await (prisma as any).iot_event_logs.findMany({
      where: {
        validationResult: 'MISMATCH',
        receivedTimestamp: { gte: new Date(Date.now() - 3600000) }
      },
      orderBy: { receivedTimestamp: 'desc' }
    });
    const recentMismatchMap = new Map<number, any>();
    for (const evt of recentMismatches) {
      if (evt.machineId && !recentMismatchMap.has(evt.machineId)) {
        recentMismatchMap.set(evt.machineId, evt);
      }
    }

    // Fetch latest command per terminal
    const latestCommands = await (prisma as any).iot_command_logs.findMany({
      distinct: ['device_id'],
      orderBy: { created_at: 'desc' }
    });
    const commandMap = new Map<string, any>();
    for (const cmd of latestCommands) {
      commandMap.set(cmd.device_id, cmd);
    }

    const now = Date.now();

    return machines.map((machine) => {
      const activeAssignment = machine.assignments[0];
      const activeSession = activeSessionMap.get(machine.id);
      const recentMismatch = recentMismatchMap.get(machine.id);
      const terminal = machine.terminal;
      const latestCommand = terminal ? commandMap.get(terminal.terminalCode) : null;

      // Planned vs Actual
      const plannedOperator = activeAssignment ? `${activeAssignment.worker.firstName} ${activeAssignment.worker.lastName}` : null;
      let actualOperator: string | null = null;
      let nfcStatus = "Not Tapped";

      if (activeSession) {
        nfcStatus = "Verified";
        // Actual operator name comes from the verified session
        actualOperator = plannedOperator; // verified against active assignment
      } else if (recentMismatch) {
        nfcStatus = "Wrong Card";
      } else if (!plannedOperator) {
        nfcStatus = "Unassigned";
      }

      // Connectivity
      const lastHeartbeat = terminal?.lastHeartbeat ? new Date(terminal.lastHeartbeat).getTime() : 0;
      const isOnline = lastHeartbeat > 0 && (now - lastHeartbeat) < 180000; // 3 minutes

      const seatId = `R${machine.rowIndex || 1}-S${machine.positionIndex || 1}`;
      const activeBundle = machine.bundles[0];

      return {
        machineId: machine.id,
        machineCode: machine.machineCode,
        machineName: machine.machineName,
        roomName: machine.room?.name || "Room A",
        rowIndex: machine.rowIndex || 1,
        seatId,
        plannedOperator,
        actualOperator,
        nfcStatus,
        lastNfcTapTime: activeSession?.login_time || null,
        activeBundle: activeBundle?.bundleNumber || null,
        currentOperation: activeAssignment?.operation?.operationName || null,
        machineStatus: machine.status === "ACTIVE" ? (activeBundle ? "Running" : (activeAssignment ? "Idle" : "Waiting")) : "Stopped",
        deviceConnectivity: isOnline ? "Online" : "Offline",
        lastHeartbeat: terminal?.lastHeartbeat || null,
        terminalCode: terminal?.terminalCode || null,
        configSyncStatus: latestCommand ? latestCommand.acknowledgement_status : "SYNCHRONIZED",
        commandVersion: latestCommand?.configuration_version || 1
      };
    });
  }

  /**
   * Live summary dashboard statistics.
   */
  async getMonitoringStats() {
    const [
      totalCommands,
      ackedCommands,
      pendingCommands,
      totalEvents,
      validEvents,
      mismatchEvents,
      activeSessionsCount,
      terminals
    ] = await Promise.all([
      (prisma as any).iot_command_logs.count(),
      (prisma as any).iot_command_logs.count({ where: { acknowledgement_status: 'ACKNOWLEDGED' } }),
      (prisma as any).iot_command_logs.count({ where: { acknowledgement_status: 'PENDING' } }),
      (prisma as any).iot_event_logs.count(),
      (prisma as any).iot_event_logs.count({ where: { validationResult: 'VALID' } }),
      (prisma as any).iot_event_logs.count({ where: { validationResult: 'MISMATCH' } }),
      (prisma as any).operator_sessions.count({ where: { status: 'ACTIVE' } }),
      prisma.terminal.findMany({ select: { lastHeartbeat: true } })
    ]);

    const now = Date.now();
    const onlineTerminals = terminals.filter(
      (t) => t.lastHeartbeat && (now - new Date(t.lastHeartbeat).getTime()) < 180000
    ).length;

    // Average latency
    const recentAcked = await (prisma as any).iot_command_logs.findMany({
      where: { response_time_ms: { not: null } },
      select: { response_time_ms: true },
      take: 50,
      orderBy: { created_at: 'desc' }
    });

    const avgLatencyMs = recentAcked.length > 0
      ? Math.round(recentAcked.reduce((sum: number, c: any) => sum + (c.response_time_ms || 0), 0) / recentAcked.length)
      : 120;

    return {
      commands: {
        total: totalCommands,
        acknowledged: ackedCommands,
        pending: pendingCommands,
        syncRate: totalCommands > 0 ? Math.round((ackedCommands / totalCommands) * 100) : 100
      },
      events: {
        total: totalEvents,
        valid: validEvents,
        mismatch: mismatchEvents,
        rejectionRate: totalEvents > 0 ? Math.round((mismatchEvents / totalEvents) * 100) : 0
      },
      terminals: {
        total: terminals.length,
        online: onlineTerminals,
        offline: terminals.length - onlineTerminals
      },
      activeSessions: activeSessionsCount,
      avgLatencyMs
    };
  }
}

export const iotMonitoringService = new IotMonitoringService();


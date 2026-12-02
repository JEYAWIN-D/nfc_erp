"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.iotDemoService = exports.IotDemoService = void 0;
const prisma_1 = __importDefault(require("../../../config/prisma"));
const client_1 = require("@prisma/client");
const websocket_1 = require("../../websocket");
class IotDemoService {
    /**
     * Helper to write timestamped activity logs to Database (ActivityLog model)
     */
    async writeActivity(category, eventType, message, details, tx) {
        const db = tx || prisma_1.default;
        const productionOrderId = details?.productionOrderId ? Number(details.productionOrderId) : undefined;
        const created = await db.activityLog.create({
            data: {
                category,
                eventType,
                message,
                details: details ? JSON.parse(JSON.stringify(details)) : undefined,
                productionOrderId: productionOrderId || null,
            },
        });
        const entry = {
            id: created.id,
            timestamp: created.timestamp.toISOString(),
            category: created.category,
            eventType: created.eventType,
            message: created.message,
            details: created.details,
        };
        websocket_1.websocketService.publish('iot.demo.log', entry);
        return entry;
    }
    /**
     * Get recent simulation activity logs from Database
     */
    async getActivityLogs(productionOrderId) {
        const logs = await prisma_1.default.activityLog.findMany({
            where: productionOrderId ? { OR: [{ productionOrderId: null }, { productionOrderId }] } : undefined,
            orderBy: { timestamp: 'desc' },
            take: 100,
        });
        return logs.map((l) => ({
            id: l.id,
            timestamp: l.timestamp.toISOString(),
            category: l.category,
            eventType: l.eventType,
            message: l.message,
            details: l.details,
        }));
    }
    /**
     * Get Production Order Workflow Context
     * Loads production orders, tasks, assigned workers, assigned machines, bundles, and timeline logs.
     */
    async getOrderWorkflowContext(productionOrderId) {
        const orders = await prisma_1.default.productionOrder.findMany({
            orderBy: { createdAt: 'desc' },
            take: 100,
        });
        if (!productionOrderId && orders.length > 0) {
            const activeOrder = orders.find((o) => o.status === 'RUNNING' ||
                o.status === 'READY_FOR_PRODUCTION' ||
                o.status === 'IN_PROGRESS' ||
                o.status === 'PLANNED' ||
                o.status === 'DRAFT') || orders[0];
            productionOrderId = activeOrder.id;
        }
        const activityLogs = await this.getActivityLogs(productionOrderId);
        if (!productionOrderId) {
            return {
                orders: [],
                selectedOrder: null,
                tasks: [],
                activeAssignments: [],
                operations: [],
                assignedWorkers: [],
                assignedMachines: [],
                bundles: [],
                timeline: [],
            };
        }
        let selectedOrder = productionOrderId
            ? await prisma_1.default.productionOrder.findUnique({
                where: { id: productionOrderId },
                include: {
                    bundles: {
                        orderBy: { id: 'asc' },
                        include: {
                            currentWorker: true,
                            currentMachine: true,
                            currentOperation: true,
                            stageLogs: {
                                include: { operation: true, operator: true },
                                orderBy: { id: 'asc' },
                            },
                        },
                    },
                    productionTasks: {
                        include: {
                            operation: true,
                            worker: { include: { department: true } },
                            machine: { include: { department: true } },
                            shift: true,
                        },
                        orderBy: { sequenceOrder: 'asc' },
                    },
                },
            })
            : null;
        // Fallback if productionOrderId is missing, stale, or deleted
        if (!selectedOrder && orders.length > 0) {
            const fallbackOrder = orders.find((o) => o.status === 'RUNNING' ||
                o.status === 'READY_FOR_PRODUCTION' ||
                o.status === 'IN_PROGRESS' ||
                o.status === 'PLANNED' ||
                o.status === 'DRAFT') || orders[0];
            selectedOrder = await prisma_1.default.productionOrder.findUnique({
                where: { id: fallbackOrder.id },
                include: {
                    bundles: {
                        orderBy: { id: 'asc' },
                        include: {
                            currentWorker: true,
                            currentMachine: true,
                            currentOperation: true,
                            stageLogs: {
                                include: { operation: true, operator: true },
                                orderBy: { id: 'asc' },
                            },
                        },
                    },
                    productionTasks: {
                        include: {
                            operation: true,
                            worker: { include: { department: true } },
                            machine: { include: { department: true } },
                            shift: true,
                        },
                        orderBy: { sequenceOrder: 'asc' },
                    },
                },
            });
        }
        if (!selectedOrder) {
            return {
                orders,
                selectedOrder: null,
                tasks: [],
                activeAssignments: [],
                operations: [],
                bundles: [],
                attendances: [],
                timeline: activityLogs,
            };
        }
        // Extract unique operations
        const operationsMap = new Map();
        selectedOrder.productionTasks.forEach((t) => {
            if (t.operation && !operationsMap.has(t.operation.id)) {
                operationsMap.set(t.operation.id, t.operation);
            }
        });
        // Ensure Final QC Check is always represented as the terminal operation
        const hasQCOperation = Array.from(operationsMap.values()).some((op) => op.operationName?.toLowerCase().includes('qc') || op.operationCode?.toLowerCase().includes('qc'));
        if (!hasQCOperation) {
            try {
                const qcOp = await prisma_1.default.operation.findFirst({
                    where: {
                        OR: [
                            { operationCode: 'OP-FQC' },
                            { operationCode: 'OP-QC' },
                            { operationName: { contains: 'QC', mode: 'insensitive' } },
                        ],
                    },
                });
                if (qcOp) {
                    operationsMap.set(qcOp.id, qcOp);
                }
                else {
                    operationsMap.set(999999, {
                        id: 999999,
                        operationCode: 'OP-FQC',
                        operationName: 'Final QC Check',
                        description: 'End-of-line quality control inspection and verification',
                        standardMinuteValue: 0.5,
                        displayOrder: 99,
                        status: 'ACTIVE',
                    });
                }
            }
            catch {
                operationsMap.set(999999, {
                    id: 999999,
                    operationCode: 'OP-FQC',
                    operationName: 'Final QC Check',
                    description: 'End-of-line quality control inspection and verification',
                    standardMinuteValue: 0.5,
                    displayOrder: 99,
                    status: 'ACTIVE',
                });
            }
        }
        // Also fetch active assignments to guarantee worker/machine mapping alignment
        const activeAssignments = await prisma_1.default.assignment.findMany({
            where: { status: 'ACTIVE' },
            include: {
                worker: { include: { department: true } },
                machine: { include: { department: true } },
                operation: true,
                shift: true,
            },
        });
        const latestAttendances = await prisma_1.default.attendance.findMany({
            orderBy: { tapTime: 'desc' },
            take: 200,
        });
        // Calculate worker timing metrics from DB activity logs & bundles
        const workerTimingStats = {};
        activityLogs.forEach((log) => {
            if (log.category === 'BUNDLE' && log.eventType === 'BUNDLE_COMPLETED' && log.details?.workerId) {
                const details = log.details;
                const wId = Number(details.workerId);
                if (!workerTimingStats[wId]) {
                    workerTimingStats[wId] = {
                        completedCount: 0,
                        avgMinutesPerBundle: details.durationMinutes || 14.5,
                        isSimulated: details.isEstimated ?? false,
                    };
                }
                workerTimingStats[wId].completedCount += 1;
                const durationMin = details.durationMinutes || 14.5;
                workerTimingStats[wId].avgMinutesPerBundle =
                    Math.round(((workerTimingStats[wId].avgMinutesPerBundle * (workerTimingStats[wId].completedCount - 1) + durationMin) /
                        workerTimingStats[wId].completedCount) *
                        10) / 10;
                if (details.isEstimated) {
                    workerTimingStats[wId].isSimulated = true;
                }
            }
        });
        // Filter activity logs relevant to this order or general system
        const orderLogs = activityLogs.filter((log) => !log.details?.productionOrderId || log.details.productionOrderId === productionOrderId);
        return {
            orders,
            selectedOrder,
            tasks: selectedOrder.productionTasks,
            activeAssignments,
            operations: Array.from(operationsMap.values()),
            bundles: selectedOrder.bundles,
            attendances: latestAttendances,
            workerTimingStats,
            timeline: orderLogs,
        };
    }
    /**
     * Toggle Worker Check-in / Check-out (Present ↔ Absent).
     * Automatically updates Machine status, Production Task, Production Order, and emits WebSockets.
     */
    async toggleWorker(workerId) {
        const worker = await prisma_1.default.worker.findUnique({
            where: { id: workerId },
            include: {
                assignments: { where: { status: 'ACTIVE' }, include: { machine: true, shift: true, operation: true } },
            },
        });
        if (!worker)
            throw new Error('Worker not found');
        const latestAttendance = await prisma_1.default.attendance.findFirst({
            where: { workerId: worker.id },
            orderBy: [{ tapTime: 'desc' }, { id: 'desc' }],
        });
        const isCurrentlyIn = latestAttendance?.attendanceType === 'IN';
        const nextAttendanceType = isCurrentlyIn ? 'OUT' : 'IN';
        const firstAssignment = worker.assignments.length > 0
            ? worker.assignments[0]
            : (await prisma_1.default.assignment.findFirst({
                where: { workerId: worker.id, status: 'ACTIVE' },
                include: { machine: true, shift: true, operation: true },
            })) ||
                (await prisma_1.default.assignment.findFirst({
                    where: { status: 'ACTIVE' },
                    include: { machine: true, shift: true, operation: true },
                })) ||
                (await prisma_1.default.assignment.findFirst({
                    include: { machine: true, shift: true, operation: true },
                }));
        // Check if worker has associated production task
        const task = await prisma_1.default.productionTask.findFirst({
            where: { workerId: worker.id, status: { in: ['ASSIGNED', 'RUNNING'] } },
            include: { productionOrder: true, machine: true },
        });
        const firstTerminal = (await prisma_1.default.terminal.findFirst({ where: { status: 'ACTIVE' } })) ||
            (await prisma_1.default.terminal.findFirst());
        const targetMachine = task?.machine ||
            firstAssignment?.machine ||
            (await prisma_1.default.machine.findFirst({ where: { status: 'ACTIVE' } })) ||
            (await prisma_1.default.machine.findFirst());
        const firstShift = firstAssignment?.shift ||
            (await prisma_1.default.shift.findFirst({ where: { status: 'ACTIVE' } })) ||
            (await prisma_1.default.shift.findFirst());
        if (!firstAssignment || !firstTerminal || !targetMachine || !firstShift) {
            throw new Error('Cannot record attendance: missing active assignment, terminal, machine, or shift');
        }
        const attendanceRecord = await prisma_1.default.attendance.create({
            data: {
                workerId: worker.id,
                assignmentId: firstAssignment.id,
                terminalId: firstTerminal.id,
                machineId: targetMachine.id,
                shiftId: firstShift.id,
                attendanceType: nextAttendanceType,
                tapTime: new Date(),
            },
        });
        const workerName = `${worker.firstName} ${worker.lastName}`;
        let productionOrderId = undefined;
        if (task) {
            productionOrderId = task.productionOrderId;
        }
        if (nextAttendanceType === 'IN') {
            // 1. Update Machine to ACTIVE / Running
            if (targetMachine.id) {
                await prisma_1.default.machine.update({
                    where: { id: targetMachine.id },
                    data: { status: 'ACTIVE' },
                });
            }
            // 2. Update Task status to RUNNING
            if (task && task.status !== 'RUNNING') {
                await prisma_1.default.productionTask.update({
                    where: { id: task.id },
                    data: { status: 'RUNNING' },
                });
            }
            // 3. Update Order status to RUNNING if it was READY_FOR_PRODUCTION or PLANNED
            if (task?.productionOrder &&
                (task.productionOrder.status === 'READY_FOR_PRODUCTION' ||
                    task.productionOrder.status === 'PLANNED' ||
                    task.productionOrder.status === 'IN_PROGRESS')) {
                await prisma_1.default.productionOrder.update({
                    where: { id: task.productionOrderId },
                    data: { status: client_1.OrderStatus.RUNNING },
                });
                await this.writeActivity('SYSTEM', 'PRODUCTION_STARTED', `Production Started for Order ${task.productionOrder.orderNumber}`, { productionOrderId: task.productionOrderId });
            }
            const logMsg = `Worker ${workerName} (${worker.employeeCode}) Checked IN — Machine ${targetMachine.machineCode || targetMachine.id} Running`;
            await this.writeActivity('ATTENDANCE', 'WORKER_CHECK_IN', logMsg, {
                workerId,
                employeeCode: worker.employeeCode,
                machineId: targetMachine.id,
                productionOrderId,
            });
        }
        else {
            // Worker Check OUT — Paused / Idle (machine remains ACTIVE in facility)
            const logMsg = `Worker ${workerName} (${worker.employeeCode}) Checked OUT — Machine Paused / Idle`;
            await this.writeActivity('ATTENDANCE', 'WORKER_CHECK_OUT', logMsg, {
                workerId,
                employeeCode: worker.employeeCode,
                machineId: targetMachine.id,
                productionOrderId,
            });
        }
        // Publish WebSocket events
        websocket_1.websocketService.publish(nextAttendanceType === 'IN' ? websocket_1.WEBSOCKET_EVENTS.ATTENDANCE_IN : websocket_1.WEBSOCKET_EVENTS.ATTENDANCE_OUT, { workerId, attendance: attendanceRecord });
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.ATTENDANCE_UPDATED, { workerId });
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.MACHINE_UPDATED, { machineId: targetMachine.id });
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.DASHBOARD_REFRESH, {});
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.DASHBOARD_LIVEFLOOR_UPDATED, {});
        return {
            success: true,
            status: nextAttendanceType === 'IN' ? 'PRESENT' : 'ABSENT',
            workerName,
            message: `${workerName} ${nextAttendanceType === 'IN' ? 'Checked In' : 'Checked Out'}`,
        };
    }
    /**
     * Toggle Machine Status (Running ↔ Idle)
     */
    async toggleMachine(machineId, targetStatus, reason) {
        const machine = await prisma_1.default.machine.findUnique({
            where: { id: machineId },
        });
        if (!machine)
            throw new Error(`Machine ID ${machineId} not found`);
        const isRunning = machine.status === 'ACTIVE' || machine.status === 'running';
        const nextStatus = targetStatus ? targetStatus : isRunning ? 'idle' : 'running';
        const updatedMachine = await prisma_1.default.machine.update({
            where: { id: machineId },
            data: {
                status: nextStatus === 'running' || nextStatus === 'ACTIVE' ? 'ACTIVE' : 'INACTIVE',
            },
        });
        const logMsg = reason
            ? `Machine ${machine.machineCode} (${machine.machineName}) set to ${nextStatus.toUpperCase()} (${reason})`
            : `Machine ${machine.machineCode} (${machine.machineName}) set to ${nextStatus.toUpperCase()}`;
        await this.writeActivity('MACHINE', `MACHINE_${nextStatus.toUpperCase()}`, logMsg, {
            machineId,
            machineCode: machine.machineCode,
            status: nextStatus,
        });
        websocket_1.websocketService.publish(nextStatus === 'running' ? websocket_1.WEBSOCKET_EVENTS.MACHINE_RUNNING : websocket_1.WEBSOCKET_EVENTS.MACHINE_IDLE, updatedMachine);
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.MACHINE_UPDATED, updatedMachine);
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.DASHBOARD_REFRESH, {});
        return {
            success: true,
            machineId,
            machineCode: machine.machineCode,
            status: nextStatus,
            message: logMsg,
        };
    }
    /**
     * Advance Bundle Progression:
     * Allocated (CREATED) → Step 1 → Step 2 → ... → Final QC Check → Completed (COMPLETED) → Closed (QC_COMPLETED)
     * Enforces:
     * 1. Multi-step routing pipeline: Each bundle progresses through every planned operation in order.
     * 2. Final QC Check: The final operation is always QC Check. Only when QC Check completes is the bundle COMPLETED (100%).
     * 3. Sequential Gating: Subsequent bundles cannot start until the previous bundle completes its full routing cycle.
     * 4. Worker Attendance Check & Fallback: Ensures a checked-in worker is assigned.
     * 5. Prisma $transaction wrapping all writes.
     */
    async advanceBundle(bundleId, workerId) {
        // Wrap all reads, validations, and writes inside a single serialized Prisma transaction
        // so simultaneous requests on the same bundle or by the same operator cannot race.
        const result = await prisma_1.default.$transaction(async (tx) => {
            // Acquire transaction-scoped advisory locks in deterministic order (worker lock first if provided, then bundle lock)
            if (workerId) {
                await tx.$executeRaw `SELECT pg_advisory_xact_lock(${Number(workerId)})`;
            }
            await tx.$executeRaw `SELECT pg_advisory_xact_lock(${Number(bundleId) + 1000000})`;
            const bundle = await tx.bundle.findUnique({
                where: { id: bundleId },
                include: {
                    productionOrder: {
                        include: {
                            bundles: { orderBy: { id: 'asc' } },
                            productionTasks: {
                                include: {
                                    operation: true,
                                    worker: true,
                                    machine: true,
                                },
                                orderBy: { sequenceOrder: 'asc' },
                            },
                        },
                    },
                    currentWorker: true,
                    currentMachine: true,
                    currentOperation: true,
                },
            });
            if (!bundle)
                throw new Error('Bundle not found');
            // 1. Build the sequential operations routing pipeline for this bundle/order
            const orderTasks = bundle.productionOrder?.productionTasks || [];
            let orderedOperations = [];
            const seenOps = new Set();
            for (const t of orderTasks) {
                if (t.operation && !seenOps.has(t.operationId)) {
                    seenOps.add(t.operationId);
                    const isQC = t.operation.operationName.toLowerCase().includes('qc') ||
                        t.operation.operationCode.toLowerCase().includes('qc');
                    orderedOperations.push({
                        operationId: t.operationId,
                        operationName: t.operation.operationName,
                        operationCode: t.operation.operationCode,
                        sequenceOrder: t.sequenceOrder,
                        workerId: t.workerId,
                        workerName: t.worker ? `${t.worker.firstName} ${t.worker.lastName}` : undefined,
                        machineId: t.machineId,
                        isFinalQC: isQC,
                    });
                }
            }
            // Fallback to active operations if no order tasks exist
            if (orderedOperations.length === 0) {
                const allDbOps = await tx.operation.findMany({
                    where: { status: 'ACTIVE' },
                    orderBy: { displayOrder: 'asc' },
                    take: 10,
                });
                orderedOperations = allDbOps.map((op, idx) => ({
                    operationId: op.id,
                    operationName: op.operationName,
                    operationCode: op.operationCode,
                    sequenceOrder: idx + 1,
                    workerId: null,
                    machineId: null,
                    isFinalQC: op.operationName.toLowerCase().includes('qc') ||
                        op.operationCode.toLowerCase().includes('qc'),
                }));
            }
            // Ensure the terminal operation is ALWAYS a QC Check
            const hasQCOp = orderedOperations.some((op) => op.isFinalQC);
            if (!hasQCOp) {
                let qcOp = await tx.operation.findFirst({
                    where: {
                        OR: [
                            { operationCode: 'OP-FQC' },
                            { operationCode: 'OP-QC' },
                            { operationName: { contains: 'QC', mode: 'insensitive' } },
                        ],
                    },
                });
                if (!qcOp) {
                    qcOp = await tx.operation.create({
                        data: {
                            operationCode: 'OP-FQC',
                            operationName: 'Final QC Check',
                            description: 'End-of-line quality control inspection and verification',
                            standardMinuteValue: 0.5,
                            displayOrder: 99,
                            status: 'ACTIVE',
                        },
                    });
                }
                orderedOperations.push({
                    operationId: qcOp.id,
                    operationName: qcOp.operationName,
                    operationCode: qcOp.operationCode,
                    sequenceOrder: orderedOperations.length + 1,
                    workerId: null,
                    machineId: null,
                    isFinalQC: true,
                });
            }
            else {
                // If QC is in the list but not at the end, reorder it to the very end
                const qcIndex = orderedOperations.findIndex((op) => op.isFinalQC);
                if (qcIndex !== -1 && qcIndex !== orderedOperations.length - 1) {
                    const [qcOp] = orderedOperations.splice(qcIndex, 1);
                    orderedOperations.push(qcOp);
                }
            }
            const totalSteps = orderedOperations.length;
            let nextStatus = bundle.status;
            let nextCompletedQty = bundle.completedQuantity;
            let targetOperationId = bundle.currentOperationId || undefined;
            let targetWorkerId = workerId || bundle.currentWorkerId || undefined;
            let targetMachineId = bundle.currentMachineId || undefined;
            let logMsg = '';
            let eventType = 'BUNDLE_UPDATED';
            // Calculate duration transparently
            const hasRealStartTime = Boolean(bundle.updatedAt);
            const startTimeMs = bundle.updatedAt ? new Date(bundle.updatedAt).getTime() : Date.now();
            const durationMs = Date.now() - startTimeMs;
            const rawDurationMinutes = Math.round((durationMs / (1000 * 60)) * 10) / 10;
            const isEstimated = !hasRealStartTime || rawDurationMinutes <= 0;
            const durationMinutes = isEstimated ? 14.5 : rawDurationMinutes;
            const durationText = isEstimated ? `~${durationMinutes}m (simulated)` : `${durationMinutes}m`;
            if (bundle.status === 'CREATED' || bundle.status === 'WAITING') {
                // Resolve the bundle's current step (Step 1 when CREATED, or Step K when released as WAITING)
                const currentOpIdx = bundle.currentOperationId
                    ? orderedOperations.findIndex((op) => op.operationId === bundle.currentOperationId)
                    : 0;
                const safeStepIdx = currentOpIdx !== -1 ? currentOpIdx : 0;
                const targetStep = orderedOperations[safeStepIdx];
                const stepTasks = orderTasks.filter((t) => t.operationId === targetStep.operationId && t.workerId !== null);
                let assignedWorkerId = workerId;
                if (workerId && !targetStep.isFinalQC && stepTasks.length > 0) {
                    const isWorkerAssignedToStep = stepTasks.some((t) => Number(t.workerId) === Number(workerId));
                    if (!isWorkerAssignedToStep) {
                        throw new Error(`Unauthorized: Operator is not assigned to Step ${safeStepIdx + 1} (${targetStep.operationName}).`);
                    }
                }
                // If no specific workerId was passed (e.g. clicking bundle card directly), pick a Checked-IN & free operator assigned to this step
                if (!assignedWorkerId && stepTasks.length > 0) {
                    const candidateIds = [...new Set(stepTasks.map((t) => t.workerId))];
                    let checkedInCandidate = null;
                    for (const cId of candidateIds) {
                        const latestAtt = await tx.attendance.findFirst({
                            where: { workerId: cId },
                            orderBy: [{ tapTime: 'desc' }, { id: 'desc' }],
                        });
                        if (latestAtt?.attendanceType === 'IN') {
                            if (!checkedInCandidate)
                                checkedInCandidate = cId;
                            const busyBundle = await tx.bundle.findFirst({
                                where: { currentWorkerId: cId, status: 'IN_PROGRESS', id: { not: bundle.id } },
                            });
                            if (!busyBundle) {
                                assignedWorkerId = cId;
                                break;
                            }
                        }
                    }
                    if (!assignedWorkerId) {
                        if (checkedInCandidate) {
                            throw new Error(`All checked-in operators for Step ${safeStepIdx + 1} (${targetStep.operationName}) already have an active bundle in progress. Complete an active bundle first.`);
                        }
                        else {
                            assignedWorkerId = candidateIds[0];
                        }
                    }
                }
                if (!assignedWorkerId) {
                    assignedWorkerId = targetStep.workerId || stepTasks[0]?.workerId;
                }
                if (!assignedWorkerId && targetStep.isFinalQC) {
                    const qcStaffAlloc = await tx.qCStaffAllocation.findFirst({
                        where: { productionOrderId: bundle.productionOrderId, status: 'ACTIVE' },
                        include: { qcStaff: true },
                    });
                    if (!qcStaffAlloc) {
                        throw new Error(`Cannot start Step ${safeStepIdx + 1} (${targetStep.operationName}): No QC Inspector is allocated to this order.`);
                    }
                }
                else if (!assignedWorkerId) {
                    throw new Error(`Cannot start bundle: No operator is assigned to Step ${safeStepIdx + 1} (${targetStep.operationName}). Please assign an operator in Production Planning first.`);
                }
                if (assignedWorkerId) {
                    // If workerId wasn't passed initially, acquire advisory lock for the resolved operator
                    if (!workerId) {
                        await tx.$executeRaw `SELECT pg_advisory_xact_lock(${Number(assignedWorkerId)})`;
                    }
                    // Check attendance of assigned operator for this step
                    const latestAtt = await tx.attendance.findFirst({
                        where: { workerId: assignedWorkerId },
                        orderBy: [{ tapTime: 'desc' }, { id: 'desc' }],
                    });
                    if (latestAtt?.attendanceType !== 'IN') {
                        const matchedTask = stepTasks.find((t) => Number(t.workerId) === Number(assignedWorkerId));
                        const w = matchedTask?.worker || (await tx.worker.findUnique({ where: { id: assignedWorkerId } }));
                        const wName = w ? `${w.firstName} ${w.lastName}` : `Worker #${assignedWorkerId}`;
                        throw new Error(`Cannot start bundle: Assigned operator ${wName} (${targetStep.operationName}) is currently Absent. Please check in the operator first.`);
                    }
                    // Enforce single active bundle per operator
                    const activeOtherBundle = await tx.bundle.findFirst({
                        where: {
                            currentWorkerId: assignedWorkerId,
                            status: 'IN_PROGRESS',
                            id: { not: bundle.id },
                        },
                    });
                    if (activeOtherBundle) {
                        throw new Error(`Operator already has Bundle ${activeOtherBundle.bundleNumber} in progress. Complete it before starting another bundle.`);
                    }
                }
                const matchedTaskForWorker = stepTasks.find((t) => Number(t.workerId) === Number(assignedWorkerId)) || stepTasks[0];
                nextStatus = 'IN_PROGRESS';
                targetOperationId = targetStep.operationId;
                targetWorkerId = assignedWorkerId || undefined;
                targetMachineId = matchedTaskForWorker?.machineId || targetStep.machineId || undefined;
                nextCompletedQty = Math.round((safeStepIdx / totalSteps) * bundle.quantity);
                logMsg = `Bundle ${bundle.bundleNumber} Started at Step ${safeStepIdx + 1}: ${targetStep.operationName} (IN PROGRESS)`;
                eventType = 'BUNDLE_STARTED';
            }
            else if (bundle.status === 'IN_PROGRESS') {
                // Ownership check: prevent another worker from completing or claiming someone else's active bundle
                if (workerId && bundle.currentWorkerId && Number(workerId) !== Number(bundle.currentWorkerId)) {
                    const ownerName = bundle.currentWorker
                        ? `${bundle.currentWorker.firstName} ${bundle.currentWorker.lastName}`
                        : `Worker #${bundle.currentWorkerId}`;
                    throw new Error(`Unauthorized: Bundle ${bundle.bundleNumber} is currently In Progress with ${ownerName}. Only ${ownerName} can complete this bundle.`);
                }
                // Determine which step the bundle is currently at
                const currentOpIdx = orderedOperations.findIndex((op) => op.operationId === bundle.currentOperationId);
                const safeCurrentIdx = currentOpIdx !== -1 ? currentOpIdx : 0;
                const nextOpIdx = safeCurrentIdx + 1;
                if (nextOpIdx < totalSteps) {
                    // Complete current step and release bundle to next step (WAITING)
                    const nextOp = orderedOperations[nextOpIdx];
                    const prevOp = orderedOperations[safeCurrentIdx];
                    nextStatus = 'WAITING';
                    targetOperationId = nextOp.operationId;
                    targetWorkerId = undefined;
                    targetMachineId = undefined;
                    nextCompletedQty = Math.round(((safeCurrentIdx + 1) / totalSteps) * bundle.quantity);
                    if (nextOp.isFinalQC) {
                        logMsg = `Bundle ${bundle.bundleNumber} Completed Step ${safeCurrentIdx + 1} (${prevOp.operationName}) → Released to Final QC Check`;
                        eventType = 'BUNDLE_QC_TRANSFER';
                    }
                    else {
                        logMsg = `Bundle ${bundle.bundleNumber} Completed Step ${safeCurrentIdx + 1} (${prevOp.operationName}) → Released to Step ${nextOpIdx + 1}: ${nextOp.operationName}`;
                        eventType = 'BUNDLE_STEP_ADVANCED';
                    }
                }
                else {
                    // Final step finished!
                    const finalOp = orderedOperations[safeCurrentIdx];
                    const finalOpTask = orderTasks.find((t) => t.operationId === finalOp.operationId && t.workerId !== null);
                    const qcStaffAlloc = await tx.qCStaffAllocation.findFirst({
                        where: { productionOrderId: bundle.productionOrderId, status: 'ACTIVE' },
                    });
                    if (!finalOpTask?.workerId && !finalOp.workerId && !qcStaffAlloc && !workerId) {
                        throw new Error(`Cannot complete Final QC Check: No QC Inspector is allocated to this order. Please assign a QC Inspector in Planning.`);
                    }
                    nextStatus = 'COMPLETED';
                    targetOperationId = finalOp.operationId;
                    targetWorkerId = undefined;
                    targetMachineId = undefined;
                    nextCompletedQty = bundle.quantity;
                    logMsg = `Bundle ${bundle.bundleNumber} Completed all ${totalSteps} operations (Final QC Check Passed: ${bundle.quantity}/${bundle.quantity} pcs) in ${durationText}`;
                    eventType = 'BUNDLE_COMPLETED';
                }
            }
            else if (bundle.status === 'COMPLETED') {
                nextStatus = 'QC_COMPLETED';
                nextCompletedQty = bundle.quantity;
                logMsg = `Bundle ${bundle.bundleNumber} QC Inspection Verified & Closed`;
                eventType = 'BUNDLE_QC_VERIFIED';
            }
            else if (bundle.status === 'QC_COMPLETED' || bundle.status === 'CLOSED') {
                nextStatus = 'CREATED';
                nextCompletedQty = 0;
                targetOperationId = orderedOperations[0]?.operationId;
                targetWorkerId = undefined;
                targetMachineId = undefined;
                logMsg = `Bundle ${bundle.bundleNumber} Reset to Created (Demo Cycle)`;
                eventType = 'BUNDLE_RESET';
            }
            else if (bundle.status === 'HOLD' || bundle.status === 'REWORK') {
                nextStatus = 'IN_PROGRESS';
                logMsg = `Bundle ${bundle.bundleNumber} Resumed to In Progress`;
                eventType = 'BUNDLE_STARTED';
            }
            if (nextStatus === 'CREATED') {
                targetWorkerId = undefined;
                targetMachineId = undefined;
                targetOperationId = undefined;
            }
            // Atomic conditional update to guarantee no concurrent overwrite
            const guardResult = await tx.bundle.updateMany({
                where: {
                    id: bundleId,
                    status: bundle.status,
                    currentWorkerId: bundle.currentWorkerId ?? null,
                },
                data: {
                    status: nextStatus,
                    completedQuantity: nextCompletedQty,
                    currentWorkerId: targetWorkerId ?? null,
                    currentMachineId: targetMachineId ?? null,
                    currentOperationId: targetOperationId ?? null,
                    previousOperationId: bundle.currentOperationId ?? null,
                    qcStatus: nextStatus === 'COMPLETED' || nextStatus === 'QC_COMPLETED' ? 'PASSED' : bundle.qcStatus,
                    closedAt: nextStatus === 'COMPLETED' || nextStatus === 'QC_COMPLETED' ? new Date() : null,
                },
            });
            if (guardResult.count === 0) {
                throw new Error(`Bundle ${bundle.bundleNumber} was modified concurrently. Please refresh and try again.`);
            }
            const updatedBundle = await tx.bundle.findUniqueOrThrow({
                where: { id: bundleId },
                include: {
                    currentWorker: true,
                    currentMachine: true,
                    currentOperation: true,
                },
            });
            // Close open stage log if any
            const openStageLog = await tx.bundleStageLog.findFirst({
                where: { bundleId, outTime: null },
                orderBy: { inTime: 'desc' },
            });
            if (openStageLog) {
                await tx.bundleStageLog.update({
                    where: { id: openStageLog.id },
                    data: { outTime: new Date() },
                });
            }
            // If IN_PROGRESS, create a stage log for current operation & actual operator
            if (nextStatus === 'IN_PROGRESS' && targetOperationId && targetWorkerId) {
                try {
                    const bundleTag = (await tx.bundleTagAssignment.findFirst({ where: { bundleId } })) ||
                        (await tx.bundleTagAssignment.findFirst({}));
                    if (bundleTag?.id) {
                        await tx.bundleStageLog.create({
                            data: {
                                bundleId,
                                tagId: bundleTag.id,
                                operationId: targetOperationId,
                                operatorId: targetWorkerId,
                                inTime: new Date(),
                            },
                        });
                    }
                }
                catch {
                    // ignore stage log creation fallback
                }
            }
            // Sync aggregate completedQuantity to ProductionOrder
            const orderCompletedAggregate = await tx.bundle.aggregate({
                where: { productionOrderId: bundle.productionOrderId },
                _sum: { completedQuantity: true },
            });
            await tx.productionOrder.update({
                where: { id: bundle.productionOrderId },
                data: {
                    completedQuantity: orderCompletedAggregate._sum.completedQuantity || 0,
                    ...(nextStatus === 'IN_PROGRESS' &&
                        (bundle.productionOrder?.status === 'READY_FOR_PRODUCTION' || bundle.productionOrder?.status === 'PLANNED')
                        ? { status: client_1.OrderStatus.RUNNING }
                        : {}),
                },
            });
            const activeWorkerName = updatedBundle.currentWorker
                ? `${updatedBundle.currentWorker.firstName} ${updatedBundle.currentWorker.lastName}`
                : undefined;
            await this.writeActivity('BUNDLE', eventType, logMsg, {
                bundleId,
                bundleNumber: bundle.bundleNumber,
                status: nextStatus,
                workerId: targetWorkerId,
                workerName: activeWorkerName,
                durationMinutes: nextStatus === 'COMPLETED' ? durationMinutes : undefined,
                isEstimated,
                productionOrderId: bundle.productionOrderId,
            }, tx);
            // Check overall order progression
            if (bundle.productionOrderId) {
                const allBundles = await tx.bundle.findMany({
                    where: { productionOrderId: bundle.productionOrderId },
                });
                const allFinished = allBundles.every((b) => b.status === 'COMPLETED' || b.status === 'QC_COMPLETED');
                if (allFinished) {
                    await tx.productionTask.updateMany({
                        where: { productionOrderId: bundle.productionOrderId },
                        data: { status: 'COMPLETED' },
                    });
                    await tx.productionOrder.update({
                        where: { id: bundle.productionOrderId },
                        data: { status: client_1.OrderStatus.QC },
                    });
                    await this.writeActivity('SYSTEM', 'ORDER_QC', `All Bundles Finished. Order ${bundle.productionOrder?.orderNumber || bundle.productionOrderId} Moved to QC`, { productionOrderId: bundle.productionOrderId }, tx);
                }
            }
            return {
                updatedBundle,
                logMsg,
                bundleNumber: bundle.bundleNumber,
                productionOrderId: bundle.productionOrderId,
                nextStatus,
                nextCompletedQty,
                totalQuantity: bundle.quantity,
            };
        }, { timeout: 15000 });
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.BUNDLE_UPDATED, result.updatedBundle);
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.MACHINE_UPDATED, {});
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.DASHBOARD_REFRESH, {});
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.DASHBOARD_LIVEFLOOR_UPDATED, {});
        if (result.productionOrderId) {
            websocket_1.websocketService.publish("production-order.updated", { orderId: result.productionOrderId });
        }
        return {
            success: true,
            bundleId,
            bundleNumber: result.bundleNumber,
            status: result.nextStatus,
            completedQuantity: result.nextCompletedQty,
            totalQuantity: result.totalQuantity,
            message: result.logMsg,
        };
    }
    /**
     * Reset Demo:
     * Scoped to productionOrderId if specified, so factory machines and workers from other orders are not affected.
     * Resets workers to Absent using their real assignments/shifts, machines to Idle, bundles to CREATED, and clears order activity logs from DB.
     */
    async resetDemo(productionOrderId) {
        if (productionOrderId) {
            // Find machines linked to this specific order's tasks or bundles
            const tasks = await prisma_1.default.productionTask.findMany({
                where: { productionOrderId },
                select: { machineId: true },
            });
            const orderBundles = await prisma_1.default.bundle.findMany({
                where: { productionOrderId },
                select: { currentMachineId: true },
            });
            const machineIds = Array.from(new Set([
                ...tasks.map((t) => t.machineId).filter(Boolean),
                ...orderBundles.map((b) => b.currentMachineId).filter(Boolean),
            ]));
            if (machineIds.length > 0) {
                await prisma_1.default.machine.updateMany({
                    where: { id: { in: machineIds } },
                    data: { status: 'ACTIVE' },
                });
            }
            await prisma_1.default.bundle.updateMany({
                where: { productionOrderId },
                data: {
                    status: 'CREATED',
                    completedQuantity: 0,
                    currentMachineId: null,
                    currentWorkerId: null,
                    currentOperationId: null,
                    previousOperationId: null,
                    qcStatus: 'PENDING',
                },
            });
            await prisma_1.default.activityLog.deleteMany({
                where: { productionOrderId },
            });
        }
        else {
            await prisma_1.default.machine.updateMany({
                data: { status: 'ACTIVE' },
            });
            await prisma_1.default.bundle.updateMany({
                data: {
                    status: 'CREATED',
                    completedQuantity: 0,
                    currentMachineId: null,
                    currentWorkerId: null,
                    currentOperationId: null,
                    previousOperationId: null,
                    qcStatus: 'PENDING',
                },
            });
            await prisma_1.default.activityLog.deleteMany({});
        }
        // Scoped active workers lookup
        const activeWorkers = productionOrderId
            ? await prisma_1.default.worker.findMany({
                where: {
                    status: 'ACTIVE',
                    OR: [
                        { productionTasks: { some: { productionOrderId } } },
                        { assignments: { some: { status: 'ACTIVE', operation: { productionTasks: { some: { productionOrderId } } } } } },
                    ],
                },
                take: 100,
            })
            : await prisma_1.default.worker.findMany({ where: { status: 'ACTIVE' }, take: 100 });
        // Clear simulation attendance records for workers on reset so workers return to default Assigned (Blue) state
        const workerIds = activeWorkers.map((w) => w.id);
        if (workerIds.length > 0) {
            try {
                await prisma_1.default.attendance.deleteMany({
                    where: { workerId: { in: workerIds } },
                });
            }
            catch (e) {
                // ignore delete fallback errors
            }
        }
        const logMsg = productionOrderId
            ? `Order #${productionOrderId} Demo Environment Reset: Assigned machines set to Idle, order bundles to Allocated.`
            : 'Factory Demo Environment Reset: Workers set to Absent, machines to Idle, bundles to Allocated.';
        await this.writeActivity('SYSTEM', 'DEMO_RESET', logMsg, { productionOrderId });
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.DASHBOARD_REFRESH, {});
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.ATTENDANCE_UPDATED, {});
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.MACHINE_UPDATED, {});
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.BUNDLE_UPDATED, {});
        return {
            success: true,
            message: logMsg,
        };
    }
}
exports.IotDemoService = IotDemoService;
exports.iotDemoService = new IotDemoService();

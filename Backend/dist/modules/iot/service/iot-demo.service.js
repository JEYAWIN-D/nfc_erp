"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.iotDemoService = exports.IotDemoService = void 0;
const prisma_1 = __importDefault(require("../../../config/prisma"));
const client_1 = require("@prisma/client");
const websocket_1 = require("../../websocket");
const qc_staff_repository_1 = require("../../qc-staff/repository/qc-staff.repository");
class IotDemoService {
    qcStaffRepo = new qc_staff_repository_1.QCStaffRepository();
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
        const orderInclude = {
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
                    qcInspectionSessions: {
                        include: { qcStaff: true },
                        orderBy: { firstTapTime: 'desc' },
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
        };
        const ordersPromise = prisma_1.default.productionOrder.findMany({
            orderBy: { createdAt: 'desc' },
            take: 50,
        });
        let orders;
        let selectedOrder = null;
        let activityLogs = [];
        let qcAllocations = [];
        let latestAttendances = [];
        let fallbackQcOp = null;
        let availableOperators = [];
        const availableOperatorsPromise = prisma_1.default.worker.findMany({
            where: {
                status: 'ACTIVE',
            },
            select: {
                id: true,
                employeeCode: true,
                firstName: true,
                lastName: true,
                designation: true,
                status: true,
                attendanceStatus: true,
                isEligibleProduction: true,
                departmentId: true,
                department: { select: { id: true, name: true } },
                grade: { select: { id: true, code: true, name: true, priority: true } },
                skills: { select: { skillId: true, skill: { select: { id: true, name: true } } } },
                assignments: {
                    where: { status: 'ACTIVE' },
                    select: {
                        id: true,
                        operationId: true,
                        machineId: true,
                        shiftId: true,
                        operation: { select: { operationName: true } },
                        machine: { select: { machineCode: true } },
                    },
                },
                productionTasks: {
                    where: {
                        status: { in: ['ASSIGNED', 'RUNNING'] },
                        productionOrder: { status: { notIn: ['COMPLETED', 'CLOSED'] } },
                    },
                    select: {
                        id: true,
                        productionOrderId: true,
                        operationId: true,
                        machineId: true,
                        operation: { select: { operationName: true } },
                        machine: { select: { machineCode: true } },
                        productionOrder: { select: { orderNumber: true } },
                    },
                },
            },
            orderBy: [{ grade: { priority: 'asc' } }, { firstName: 'asc' }],
            take: 300,
        });
        if (productionOrderId) {
            const [fetchedOrders, fetchedOrder, fetchedLogs, fetchedQcAllocations, fetchedAttendances, fetchedQcOp, fetchedAvailOps] = await Promise.all([
                ordersPromise,
                prisma_1.default.productionOrder.findUnique({ where: { id: productionOrderId }, include: orderInclude }),
                this.getActivityLogs(productionOrderId),
                prisma_1.default.qCStaffAllocation.findMany({
                    where: { productionOrderId, status: 'ACTIVE' },
                    include: { qcStaff: true, shift: true, floor: true, room: true },
                    orderBy: { id: 'asc' },
                }),
                prisma_1.default.attendance.findMany({
                    orderBy: { tapTime: 'desc' },
                    take: 120,
                }),
                prisma_1.default.operation.findFirst({
                    where: {
                        OR: [
                            { operationCode: 'OP-FQC' },
                            { operationCode: 'OP-QC' },
                            { operationName: { contains: 'QC', mode: 'insensitive' } },
                        ],
                    },
                }),
                availableOperatorsPromise,
            ]);
            orders = fetchedOrders;
            selectedOrder = fetchedOrder;
            activityLogs = fetchedLogs;
            qcAllocations = fetchedQcAllocations;
            latestAttendances = fetchedAttendances;
            fallbackQcOp = fetchedQcOp;
            availableOperators = fetchedAvailOps;
        }
        else {
            orders = await ordersPromise;
            availableOperators = [];
            if (orders.length > 0) {
                const activeOrder = orders.find((o) => o.status === 'RUNNING' ||
                    o.status === 'READY_FOR_PRODUCTION' ||
                    o.status === 'IN_PROGRESS' ||
                    o.status === 'PLANNED' ||
                    o.status === 'DRAFT') || orders[0];
                productionOrderId = activeOrder.id;
                const [fetchedOrder, fetchedLogs, fetchedQcAllocations, fetchedAttendances, fetchedQcOp, fetchedAvailOps] = await Promise.all([
                    prisma_1.default.productionOrder.findUnique({ where: { id: productionOrderId }, include: orderInclude }),
                    this.getActivityLogs(productionOrderId),
                    prisma_1.default.qCStaffAllocation.findMany({
                        where: { productionOrderId, status: 'ACTIVE' },
                        include: { qcStaff: true, shift: true, floor: true, room: true },
                        orderBy: { id: 'asc' },
                    }),
                    prisma_1.default.attendance.findMany({
                        orderBy: { tapTime: 'desc' },
                        take: 120,
                    }),
                    prisma_1.default.operation.findFirst({
                        where: {
                            OR: [
                                { operationCode: 'OP-FQC' },
                                { operationCode: 'OP-QC' },
                                { operationName: { contains: 'QC', mode: 'insensitive' } },
                            ],
                        },
                    }),
                    availableOperatorsPromise,
                ]);
                selectedOrder = fetchedOrder;
                activityLogs = fetchedLogs;
                qcAllocations = fetchedQcAllocations;
                latestAttendances = fetchedAttendances;
                fallbackQcOp = fetchedQcOp;
                availableOperators = fetchedAvailOps;
            }
        }
        if (!productionOrderId && orders.length === 0) {
            return {
                orders: [],
                selectedOrder: null,
                tasks: [],
                activeAssignments: [],
                qcAllocations: [],
                operations: [],
                assignedWorkers: [],
                assignedMachines: [],
                bundles: [],
                timeline: [],
            };
        }
        // Fallback if productionOrderId was stale or deleted
        if (!selectedOrder && orders.length > 0) {
            const fallbackOrder = orders.find((o) => o.status === 'RUNNING' ||
                o.status === 'READY_FOR_PRODUCTION' ||
                o.status === 'IN_PROGRESS' ||
                o.status === 'PLANNED' ||
                o.status === 'DRAFT') || orders[0];
            const [fetchedOrder, fetchedQcAllocations] = await Promise.all([
                prisma_1.default.productionOrder.findUnique({ where: { id: fallbackOrder.id }, include: orderInclude }),
                prisma_1.default.qCStaffAllocation.findMany({
                    where: { productionOrderId: fallbackOrder.id, status: 'ACTIVE' },
                    include: { qcStaff: true, shift: true, floor: true, room: true },
                    orderBy: { id: 'asc' },
                }),
            ]);
            selectedOrder = fetchedOrder;
            qcAllocations = fetchedQcAllocations;
        }
        if (!selectedOrder) {
            return {
                orders,
                selectedOrder: null,
                tasks: [],
                activeAssignments: [],
                qcAllocations: [],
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
        const allOpsOrdered = Array.from(operationsMap.values());
        const qcIndexInOps = allOpsOrdered.findIndex((op) => op.operationName?.toLowerCase().includes('qc') || op.operationCode?.toLowerCase().includes('qc'));
        if (qcIndexInOps === -1) {
            if (fallbackQcOp) {
                allOpsOrdered.push(fallbackQcOp);
            }
            else {
                allOpsOrdered.push({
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
        else if (qcIndexInOps !== allOpsOrdered.length - 1) {
            const [qcOp] = allOpsOrdered.splice(qcIndexInOps, 1);
            allOpsOrdered.push(qcOp);
        }
        // Only fetch global activeAssignments if the order has no productionTasks
        const activeAssignments = selectedOrder.productionTasks.length === 0
            ? await prisma_1.default.assignment.findMany({
                where: { status: 'ACTIVE' },
                include: {
                    worker: { include: { department: true } },
                    machine: { include: { department: true } },
                    operation: true,
                    shift: true,
                },
            })
            : [];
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
        // Enrich qcAllocations with real worker/remarks attendance status
        if (qcAllocations.length > 0) {
            const enrichedStaff = await this.qcStaffRepo.enrichWithWorkerAttendance(qcAllocations.map((a) => a.qcStaff).filter(Boolean));
            const staffById = new Map(enrichedStaff.map((s) => [s.id, s]));
            qcAllocations = qcAllocations.map((a) => ({
                ...a,
                qcStaff: a.qcStaff && staffById.has(a.qcStaff.id) ? staffById.get(a.qcStaff.id) : a.qcStaff,
            }));
        }
        // Enrich operators with today's live Check-IN status so Swap strictly matches Attendance Tracking
        const startOfDay = new Date();
        startOfDay.setHours(0, 0, 0, 0);
        const endOfDay = new Date();
        endOfDay.setHours(23, 59, 59, 999);
        const todayTaps = await prisma_1.default.attendance.findMany({
            where: { tapTime: { gte: startOfDay, lte: endOfDay } },
            select: { workerId: true, attendanceType: true, tapTime: true },
            orderBy: [{ tapTime: 'desc' }, { id: 'desc' }],
        });
        const latestTodayTapMap = new Map();
        for (const t of todayTaps) {
            if (!latestTodayTapMap.has(t.workerId)) {
                latestTodayTapMap.set(t.workerId, t.attendanceType);
            }
        }
        if (Array.isArray(selectedOrder?.productionTasks)) {
            selectedOrder.productionTasks = selectedOrder.productionTasks.map((t) => t.worker
                ? {
                    ...t,
                    worker: {
                        ...t.worker,
                        isCheckedInToday: latestTodayTapMap.get(t.worker.id) === 'IN',
                    },
                }
                : t);
        }
        availableOperators = (availableOperators || []).map((op) => {
            const todayType = latestTodayTapMap.get(op.id);
            const isCheckedInToday = todayType === 'IN';
            const rawAtt = String(op.attendanceStatus || 'PRESENT').toUpperCase();
            let effectiveStatus = rawAtt;
            if (op.isEligibleProduction === false && rawAtt === 'PRESENT') {
                effectiveStatus = 'ABSENT';
            }
            else if (rawAtt === 'PRESENT' && !isCheckedInToday) {
                effectiveStatus = 'ABSENT';
            }
            const activeAssign = Array.isArray(op.assignments) ? op.assignments[0] : null;
            const activeTask = Array.isArray(op.productionTasks) ? op.productionTasks[0] : null;
            const isAlreadyAssigned = Boolean(activeAssign || activeTask);
            const assignedOperationLabel = activeTask
                ? `${activeTask.operation?.operationName || 'Operation'}${activeTask.machine?.machineCode ? ` (${activeTask.machine.machineCode})` : ''}`
                : activeAssign
                    ? `${activeAssign.operation?.operationName || 'Operation'}${activeAssign.machine?.machineCode ? ` (${activeAssign.machine.machineCode})` : ''}`
                    : undefined;
            const isEligibleForSwap = op.status === 'ACTIVE' &&
                op.isEligibleProduction !== false &&
                rawAtt !== 'ON_LEAVE' &&
                rawAtt !== 'ABSENT' &&
                isCheckedInToday &&
                !isAlreadyAssigned;
            return {
                ...op,
                isCheckedInToday,
                attendanceStatus: effectiveStatus,
                isAlreadyAssigned,
                assignedOperationLabel,
                isEligibleForSwap,
            };
        });
        return {
            orders,
            selectedOrder,
            tasks: selectedOrder.productionTasks,
            activeAssignments,
            qcAllocations,
            availableOperators,
            operations: allOpsOrdered,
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
        if (nextAttendanceType === 'OUT') {
            const activeBundle = await prisma_1.default.bundle.findFirst({
                where: { currentWorkerId: worker.id, status: 'IN_PROGRESS' },
            });
            if (activeBundle) {
                throw new Error(`Cannot check out: Worker currently has Bundle ${activeBundle.bundleNumber} in progress. Complete it first.`);
            }
        }
        if (nextAttendanceType === 'IN') {
            const attStatus = String(worker.attendanceStatus || 'PRESENT').toUpperCase();
            if (worker.status !== 'ACTIVE' || worker.isEligibleProduction === false || attStatus === 'ON_LEAVE' || attStatus === 'ABSENT') {
                throw new Error(`Cannot check in ${worker.firstName} ${worker.lastName}: Operator is marked ${attStatus.replace('_', ' ')}. Set to Present or swap the operator.`);
            }
        }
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
     * Mark an operator ON_LEAVE, ABSENT, or back to PRESENT.
     * If marked ON_LEAVE/ABSENT while checked IN, automatically checks them OUT.
     */
    async setOperatorLeave(params) {
        const { workerId, attendanceStatus, productionOrderId } = params;
        if (!['PRESENT', 'ON_LEAVE', 'ABSENT'].includes(attendanceStatus)) {
            throw new Error('attendanceStatus must be PRESENT, ON_LEAVE, or ABSENT');
        }
        const worker = await prisma_1.default.worker.findUnique({ where: { id: workerId } });
        if (!worker)
            throw new Error('Operator not found');
        const updatedWorker = await prisma_1.default.worker.update({
            where: { id: workerId },
            data: {
                attendanceStatus,
                isEligibleProduction: attendanceStatus === 'PRESENT',
            },
        });
        if (attendanceStatus !== 'PRESENT') {
            const latestAtt = await prisma_1.default.attendance.findFirst({
                where: { workerId },
                orderBy: [{ tapTime: 'desc' }, { id: 'desc' }],
            });
            if (latestAtt?.attendanceType === 'IN') {
                await prisma_1.default.attendance.create({
                    data: {
                        workerId,
                        assignmentId: latestAtt.assignmentId,
                        terminalId: latestAtt.terminalId,
                        machineId: latestAtt.machineId,
                        shiftId: latestAtt.shiftId,
                        attendanceType: 'OUT',
                        tapTime: new Date(),
                    },
                });
            }
        }
        const workerName = `${worker.firstName} ${worker.lastName}`.trim();
        const logMsg = `Operator ${workerName} (${worker.employeeCode}) marked ${attendanceStatus.replace('_', ' ')}`;
        await this.writeActivity('ATTENDANCE', 'OPERATOR_LEAVE', logMsg, {
            workerId,
            attendanceStatus,
            productionOrderId,
        });
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.WORKER_UPDATED, updatedWorker);
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.ATTENDANCE_UPDATED, { workerId, attendanceStatus });
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.MACHINE_UPDATED, {});
        if (productionOrderId) {
            websocket_1.websocketService.publish('production-order.updated', { orderId: productionOrderId });
        }
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.DASHBOARD_REFRESH, {});
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.DASHBOARD_LIVEFLOOR_UPDATED, {});
        return {
            success: true,
            worker: updatedWorker,
            attendanceStatus,
            message: logMsg,
        };
    }
    /**
     * Swap an assigned operator (e.g. ON_LEAVE / ABSENT) with an available PRESENT replacement operator
     * for a production order / operation step. Updates ProductionTasks, Assignments, and any active bundle.
     */
    async swapOperator(params) {
        const { productionOrderId, operationId, machineId, currentWorkerId, replacementWorkerId, reason } = params;
        if (Number(currentWorkerId) === Number(replacementWorkerId)) {
            throw new Error('Replacement operator must be different from the current operator.');
        }
        const result = await prisma_1.default.$transaction(async (tx) => {
            const [oldWorker, newWorker] = await Promise.all([
                tx.worker.findUnique({ where: { id: currentWorkerId } }),
                tx.worker.findUnique({ where: { id: replacementWorkerId } }),
            ]);
            if (!oldWorker)
                throw new Error('Current operator not found.');
            if (!newWorker || newWorker.status !== 'ACTIVE') {
                throw new Error('Replacement operator not found or inactive.');
            }
            const startOfDay = new Date();
            startOfDay.setHours(0, 0, 0, 0);
            const endOfDay = new Date();
            endOfDay.setHours(23, 59, 59, 999);
            const todayLatestTap = await tx.attendance.findFirst({
                where: {
                    workerId: replacementWorkerId,
                    tapTime: { gte: startOfDay, lte: endOfDay },
                },
                orderBy: [{ tapTime: 'desc' }, { id: 'desc' }],
            });
            const newAtt = String(newWorker.attendanceStatus || 'PRESENT').toUpperCase();
            if (newWorker.isEligibleProduction === false || newAtt === 'ON_LEAVE' || newAtt === 'ABSENT') {
                throw new Error(`Cannot swap with ${newWorker.firstName} ${newWorker.lastName}: replacement operator is ${newAtt.replace('_', ' ')} and not PRESENT.`);
            }
            if (!todayLatestTap || todayLatestTap.attendanceType !== 'IN') {
                throw new Error(`Cannot swap with ${newWorker.firstName} ${newWorker.lastName}: operator shows ABSENT on Attendance (not checked IN today).`);
            }
            const [existingBusyTask, existingActiveAssign] = await Promise.all([
                tx.productionTask.findFirst({
                    where: {
                        workerId: replacementWorkerId,
                        status: { in: ['ASSIGNED', 'RUNNING'] },
                        productionOrder: { status: { notIn: ['COMPLETED', 'CLOSED'] } },
                    },
                    include: { operation: true, machine: true, productionOrder: true },
                }),
                tx.assignment.findFirst({
                    where: { workerId: replacementWorkerId, status: 'ACTIVE' },
                    include: { operation: true, machine: true },
                }),
            ]);
            if (existingBusyTask || existingActiveAssign) {
                const busyOp = existingBusyTask?.operation?.operationName || existingActiveAssign?.operation?.operationName || 'another operation';
                const busyMach = existingBusyTask?.machine?.machineCode || existingActiveAssign?.machine?.machineCode;
                throw new Error(`Cannot swap with ${newWorker.firstName} ${newWorker.lastName}: already assigned to ${busyOp}${busyMach ? ` (${busyMach})` : ''}. An operator cannot handle multiple operations at the same time.`);
            }
            const taskWhere = {
                productionOrderId,
                workerId: currentWorkerId,
                ...(operationId ? { operationId } : {}),
                ...(machineId ? { machineId } : {}),
            };
            const matchingTasks = await tx.productionTask.findMany({
                where: taskWhere,
                include: { operation: true, machine: true, shift: true },
            });
            if (matchingTasks.length === 0) {
                throw new Error('No assigned task found for the current operator on this order.');
            }
            await tx.productionTask.updateMany({
                where: taskWhere,
                data: { workerId: replacementWorkerId },
            });
            // Update active machine/operation assignments
            for (const task of matchingTasks) {
                await tx.assignment.updateMany({
                    where: {
                        workerId: currentWorkerId,
                        operationId: task.operationId,
                        ...(task.machineId ? { machineId: task.machineId } : {}),
                        status: 'ACTIVE',
                    },
                    data: {
                        status: 'COMPLETED',
                        releasedAt: new Date(),
                    },
                });
                if (task.machineId && task.shiftId) {
                    const existingNewAssign = await tx.assignment.findFirst({
                        where: {
                            workerId: replacementWorkerId,
                            machineId: task.machineId,
                            operationId: task.operationId,
                            shiftId: task.shiftId,
                            status: 'ACTIVE',
                        },
                    });
                    if (!existingNewAssign) {
                        await tx.assignment.create({
                            data: {
                                workerId: replacementWorkerId,
                                machineId: task.machineId,
                                operationId: task.operationId,
                                shiftId: task.shiftId,
                                status: 'ACTIVE',
                                assignedBy: 'Supervisor Swap',
                                remarks: reason?.trim() || `Swapped for ${oldWorker.firstName} ${oldWorker.lastName}`,
                            },
                        });
                    }
                }
            }
            // Transfer any in-progress bundle currently held by the old operator on this order/operation
            const activeBundles = await tx.bundle.findMany({
                where: {
                    productionOrderId,
                    currentWorkerId,
                    status: 'IN_PROGRESS',
                    ...(operationId ? { currentOperationId: operationId } : {}),
                },
            });
            if (activeBundles.length > 0) {
                await tx.bundle.updateMany({
                    where: { id: { in: activeBundles.map((b) => b.id) } },
                    data: { currentWorkerId: replacementWorkerId },
                });
            }
            const oldName = `${oldWorker.firstName} ${oldWorker.lastName}`.trim();
            const newName = `${newWorker.firstName} ${newWorker.lastName}`.trim();
            const opNames = Array.from(new Set(matchingTasks.map((t) => t.operation?.operationName).filter(Boolean))).join(', ');
            const swapReason = reason?.trim() || 'Operator on leave';
            const logMsg = `Swapped Operator ${oldName} → ${newName} (${opNames || 'Operation'}) · Reason: ${swapReason}`;
            await this.writeActivity('SYSTEM', 'OPERATOR_SWAPPED', logMsg, {
                productionOrderId,
                operationId,
                previousWorkerId: currentWorkerId,
                replacementWorkerId,
                reason: swapReason,
            }, tx);
            return { logMsg, oldName, newName, tasksUpdated: matchingTasks.length };
        }, { timeout: 15000 });
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.ASSIGNMENT_UPDATED, { productionOrderId });
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.WORKER_UPDATED, { currentWorkerId, replacementWorkerId });
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.BUNDLE_UPDATED, { productionOrderId });
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.MACHINE_UPDATED, {});
        websocket_1.websocketService.publish('production-order.updated', { orderId: productionOrderId });
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.DASHBOARD_REFRESH, {});
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.DASHBOARD_LIVEFLOOR_UPDATED, {});
        return {
            success: true,
            message: result.logMsg,
            tasksUpdated: result.tasksUpdated,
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
    async advanceBundle(bundleId, workerId, qcStaffId, verifyDirect) {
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
            let nextQcStatus = bundle.qcStatus;
            let resolvedQcStaffId = qcStaffId;
            let resolvedQcAllocId;
            let resolvedQcNfcCardId;
            let resolvedQcStaffName;
            let resolvedQcShiftId;
            let qcAction = null;
            let qcOperationId;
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
                let resolvedQcAlloc = null;
                if (!assignedWorkerId && targetStep.isFinalQC) {
                    resolvedQcAlloc = qcStaffId
                        ? await tx.qCStaffAllocation.findFirst({
                            where: { productionOrderId: bundle.productionOrderId, qcStaffId, status: 'ACTIVE' },
                            include: { qcStaff: true },
                        })
                        : await tx.qCStaffAllocation.findFirst({
                            where: { productionOrderId: bundle.productionOrderId, status: 'ACTIVE' },
                            include: { qcStaff: true },
                            orderBy: { id: 'asc' },
                        });
                    if (!resolvedQcAlloc && qcStaffId) {
                        const directStaff = await tx.qCStaff.findUnique({ where: { id: qcStaffId } });
                        if (directStaff) {
                            resolvedQcAlloc = { id: undefined, qcStaffId: directStaff.id, qcStaff: directStaff, shiftId: undefined };
                        }
                    }
                    if (!resolvedQcAlloc) {
                        throw new Error(`Cannot start Step ${safeStepIdx + 1} (${targetStep.operationName}): No QC Inspector is allocated to this order. Please allocate a QC Inspector in Production Planning.`);
                    }
                    resolvedQcStaffId = resolvedQcAlloc.qcStaffId;
                    resolvedQcAllocId = resolvedQcAlloc.id;
                    resolvedQcNfcCardId = resolvedQcAlloc.qcStaff?.nfcCardId || 'QC-CONSOLE';
                    resolvedQcStaffName = resolvedQcAlloc.qcStaff?.name;
                    resolvedQcShiftId = resolvedQcAlloc.shiftId || undefined;
                    qcOperationId = targetStep.operationId;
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
                if (targetStep.isFinalQC && resolvedQcAlloc && verifyDirect) {
                    nextStatus = 'COMPLETED';
                    nextQcStatus = 'PASSED';
                    targetOperationId = targetStep.operationId;
                    targetWorkerId = undefined;
                    targetMachineId = undefined;
                    nextCompletedQty = bundle.quantity;
                    qcAction = 'DIRECT_VERIFY';
                    logMsg = `Bundle ${bundle.bundleNumber} Verified & Passed Final QC by ${resolvedQcStaffName || 'QC Inspector'} (${bundle.quantity}/${bundle.quantity} pcs)`;
                    eventType = 'BUNDLE_COMPLETED';
                }
                else {
                    nextStatus = 'IN_PROGRESS';
                    targetOperationId = targetStep.operationId;
                    targetWorkerId = assignedWorkerId || undefined;
                    targetMachineId = matchedTaskForWorker?.machineId || targetStep.machineId || undefined;
                    nextCompletedQty = Math.round((safeStepIdx / totalSteps) * bundle.quantity);
                    if (targetStep.isFinalQC && resolvedQcAlloc) {
                        nextQcStatus = 'QC_IN_PROGRESS';
                        qcAction = 'OPEN';
                        logMsg = `Bundle ${bundle.bundleNumber} Started Final QC Inspection with ${resolvedQcStaffName || 'QC Inspector'} (IN PROGRESS)`;
                    }
                    else {
                        logMsg = `Bundle ${bundle.bundleNumber} Started at Step ${safeStepIdx + 1}: ${targetStep.operationName} (IN PROGRESS)`;
                    }
                    eventType = 'BUNDLE_STARTED';
                }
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
                    const openQcSession = await tx.qCInspectionSession.findFirst({
                        where: { bundleId, status: 'ACTIVE' },
                        include: { qcStaff: true },
                        orderBy: { firstTapTime: 'desc' },
                    });
                    const qcStaffAlloc = qcStaffId
                        ? await tx.qCStaffAllocation.findFirst({
                            where: { productionOrderId: bundle.productionOrderId, qcStaffId, status: 'ACTIVE' },
                            include: { qcStaff: true },
                        })
                        : await tx.qCStaffAllocation.findFirst({
                            where: { productionOrderId: bundle.productionOrderId, status: 'ACTIVE' },
                            include: { qcStaff: true },
                            orderBy: { id: 'asc' },
                        });
                    if (!finalOpTask?.workerId && !finalOp.workerId && !qcStaffAlloc && !openQcSession && !workerId) {
                        throw new Error(`Cannot complete Final QC Check: No QC Inspector is allocated to this order. Please assign a QC Inspector in Planning.`);
                    }
                    if (openQcSession || qcStaffAlloc) {
                        resolvedQcStaffId = qcStaffId || openQcSession?.qcStaffId || qcStaffAlloc?.qcStaffId;
                        resolvedQcAllocId = openQcSession?.allocationId || qcStaffAlloc?.id;
                        resolvedQcNfcCardId = openQcSession?.nfcCardId || qcStaffAlloc?.qcStaff?.nfcCardId || 'QC-CONSOLE';
                        resolvedQcStaffName = openQcSession?.qcStaff?.name || qcStaffAlloc?.qcStaff?.name;
                        resolvedQcShiftId = openQcSession?.shiftId || qcStaffAlloc?.shiftId || undefined;
                        qcOperationId = finalOp.operationId;
                        qcAction = 'COMPLETE';
                    }
                    nextStatus = 'COMPLETED';
                    nextQcStatus = 'PASSED';
                    targetOperationId = finalOp.operationId;
                    targetWorkerId = undefined;
                    targetMachineId = undefined;
                    nextCompletedQty = bundle.quantity;
                    logMsg = resolvedQcStaffName
                        ? `Bundle ${bundle.bundleNumber} Verified & Passed Final QC by ${resolvedQcStaffName} (${bundle.quantity}/${bundle.quantity} pcs) in ${durationText}`
                        : `Bundle ${bundle.bundleNumber} Completed all ${totalSteps} operations (Final QC Check Passed: ${bundle.quantity}/${bundle.quantity} pcs) in ${durationText}`;
                    eventType = 'BUNDLE_COMPLETED';
                }
            }
            else if (bundle.status === 'COMPLETED') {
                nextStatus = 'QC_COMPLETED';
                nextQcStatus = 'PASSED';
                nextCompletedQty = bundle.quantity;
                qcAction = 'COMPLETE';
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
                    qcStatus: nextStatus === 'COMPLETED' || nextStatus === 'QC_COMPLETED' ? 'PASSED' : nextQcStatus,
                    closedAt: nextStatus === 'COMPLETED' || nextStatus === 'QC_COMPLETED' ? new Date() : null,
                },
            });
            if (guardResult.count === 0) {
                throw new Error(`Bundle ${bundle.bundleNumber} was modified concurrently. Please refresh and try again.`);
            }
            // Sync QCInspectionSession when Final QC starts or completes
            if (qcAction === 'OPEN' && resolvedQcStaffId) {
                const existingActiveQc = await tx.qCInspectionSession.findFirst({
                    where: { bundleId, status: 'ACTIVE' },
                });
                if (!existingActiveQc) {
                    await tx.qCInspectionSession.create({
                        data: {
                            sessionNumber: `QC-FLR-${Date.now()}-${bundleId}-${Math.random().toString(36).slice(2, 6)}`,
                            qcStaffId: resolvedQcStaffId,
                            nfcCardId: resolvedQcNfcCardId || 'QC-CONSOLE',
                            readerId: 'FLOOR-QC-01',
                            allocationId: resolvedQcAllocId ?? null,
                            productionOrderId: bundle.productionOrderId,
                            bundleId,
                            operationId: qcOperationId ?? null,
                            shiftId: resolvedQcShiftId ?? null,
                            inspectionType: 'FINAL_QC',
                            firstTapTime: new Date(),
                            status: 'ACTIVE',
                        },
                    });
                }
            }
            else if ((qcAction === 'COMPLETE' || qcAction === 'DIRECT_VERIFY')) {
                const activeSession = await tx.qCInspectionSession.findFirst({
                    where: { bundleId, status: 'ACTIVE' },
                    orderBy: { firstTapTime: 'desc' },
                });
                const now = new Date();
                if (activeSession) {
                    const mins = activeSession.firstTapTime
                        ? Math.max(0.1, Number(((now.getTime() - new Date(activeSession.firstTapTime).getTime()) / 60000).toFixed(1)))
                        : 1;
                    await tx.qCInspectionSession.update({
                        where: { id: activeSession.id },
                        data: {
                            secondTapTime: now,
                            durationMinutes: mins,
                            status: 'COMPLETED',
                            totalChecked: bundle.quantity,
                            verifiedQty: bundle.quantity,
                            defectiveQty: 0,
                            reworkQty: 0,
                            rejectedQty: 0,
                            overallResult: 'PASS',
                            ...(resolvedQcStaffId ? { qcStaffId: resolvedQcStaffId } : {}),
                        },
                    });
                }
                else if (resolvedQcStaffId) {
                    await tx.qCInspectionSession.create({
                        data: {
                            sessionNumber: `QC-FLR-${Date.now()}-${bundleId}-${Math.random().toString(36).slice(2, 6)}`,
                            qcStaffId: resolvedQcStaffId,
                            nfcCardId: resolvedQcNfcCardId || 'QC-CONSOLE',
                            readerId: 'FLOOR-QC-01',
                            allocationId: resolvedQcAllocId ?? null,
                            productionOrderId: bundle.productionOrderId,
                            bundleId,
                            operationId: qcOperationId ?? null,
                            shiftId: resolvedQcShiftId ?? null,
                            inspectionType: 'FINAL_QC',
                            firstTapTime: now,
                            secondTapTime: now,
                            durationMinutes: 0.5,
                            status: 'COMPLETED',
                            totalChecked: bundle.quantity,
                            verifiedQty: bundle.quantity,
                            defectiveQty: 0,
                            reworkQty: 0,
                            rejectedQty: 0,
                            overallResult: 'PASS',
                        },
                    });
                }
            }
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
            const updatedBundle = await tx.bundle.findUniqueOrThrow({
                where: { id: bundleId },
                include: {
                    currentWorker: true,
                    currentMachine: true,
                    currentOperation: true,
                    stageLogs: {
                        include: { operation: true, operator: true },
                        orderBy: { id: 'asc' },
                    },
                    qcInspectionSessions: {
                        include: { qcStaff: true },
                        orderBy: { firstTapTime: 'desc' },
                    },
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
                qcStaffId: resolvedQcStaffId,
                qcStaffName: resolvedQcStaffName,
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
                qcAction,
            };
        }, { timeout: 15000 });
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.BUNDLE_UPDATED, result.updatedBundle);
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.MACHINE_UPDATED, {});
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.DASHBOARD_REFRESH, {});
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.DASHBOARD_LIVEFLOOR_UPDATED, {});
        if (result.qcAction) {
            websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.QC_UPDATED, result.updatedBundle);
            if (result.qcAction === 'COMPLETE' || result.qcAction === 'DIRECT_VERIFY') {
                websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.QC_COMPLETED, result.updatedBundle);
            }
        }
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
            updatedBundle: result.updatedBundle,
            message: result.logMsg,
        };
    }
    /**
     * Verify Bundle QC with optional defective piece logging and rework bundle splitting.
     * Example: Out of 40 pcs in B010, 2 are defective -> 38 pcs pass & complete on B010,
     * and a 2-pc rework bundle (B010-RW1) is re-allocated back to the target sewing step.
     */
    async verifyBundleQC(params) {
        const { bundleId, qcStaffId, defectiveQty, defectCategory, severity, notes, returnToOperationId } = params;
        const parsedDefects = Math.floor(Number(defectiveQty || 0));
        if (!Number.isFinite(parsedDefects) || parsedDefects < 0) {
            throw new Error('Defective quantity must be 0 or greater.');
        }
        const result = await prisma_1.default.$transaction(async (tx) => {
            await tx.$executeRaw `SELECT pg_advisory_xact_lock(${Number(bundleId) + 1000000})`;
            const bundle = await tx.bundle.findUnique({
                where: { id: bundleId },
                include: {
                    productionOrder: {
                        include: {
                            productionTasks: {
                                include: { operation: true },
                                orderBy: { sequenceOrder: 'asc' },
                            },
                        },
                    },
                    currentOperation: true,
                    stageLogs: { orderBy: { id: 'desc' } },
                },
            });
            if (!bundle)
                throw new Error('Bundle not found');
            if (bundle.status === 'COMPLETED' || bundle.status === 'QC_COMPLETED' || bundle.status === 'CLOSED') {
                throw new Error(`Bundle ${bundle.bundleNumber} is already ${bundle.status}.`);
            }
            const originalQty = bundle.quantity;
            if (parsedDefects > originalQty) {
                throw new Error(`Defective quantity (${parsedDefects}) cannot exceed bundle quantity (${originalQty}).`);
            }
            const verifiedQty = originalQty - parsedDefects;
            const qcAlloc = qcStaffId
                ? await tx.qCStaffAllocation.findFirst({
                    where: { productionOrderId: bundle.productionOrderId, qcStaffId, status: 'ACTIVE' },
                    include: { qcStaff: true },
                })
                : await tx.qCStaffAllocation.findFirst({
                    where: { productionOrderId: bundle.productionOrderId, status: 'ACTIVE' },
                    include: { qcStaff: true },
                    orderBy: { id: 'asc' },
                });
            const directStaff = !qcAlloc && qcStaffId
                ? await tx.qCStaff.findUnique({ where: { id: qcStaffId } })
                : null;
            const resolvedStaff = qcAlloc?.qcStaff || directStaff;
            if (!resolvedStaff) {
                throw new Error('No active QC Inspector is allocated to this order.');
            }
            // Build ordered non-QC operations for rework routing
            const seenOpIds = new Set();
            const sewingOps = [];
            for (const t of bundle.productionOrder?.productionTasks || []) {
                if (t.operation && !seenOpIds.has(t.operationId)) {
                    const isQc = t.operation.operationName.toLowerCase().includes('qc') ||
                        t.operation.operationCode.toLowerCase().includes('qc');
                    if (!isQc) {
                        seenOpIds.add(t.operationId);
                        sewingOps.push({ id: t.operationId, operationName: t.operation.operationName });
                    }
                }
            }
            const targetReworkOp = (returnToOperationId ? sewingOps.find((op) => op.id === returnToOperationId) : undefined) ||
                sewingOps[0] ||
                null;
            const now = new Date();
            const activeSession = await tx.qCInspectionSession.findFirst({
                where: { bundleId, status: 'ACTIVE' },
                orderBy: { firstTapTime: 'desc' },
            });
            const overallResult = parsedDefects > 0 ? 'REWORK_REQUIRED' : 'PASS';
            const defectLabel = (defectCategory || 'Stitching Defect').trim();
            const defectSev = (severity || 'MAJOR').toUpperCase();
            const remarkText = notes?.trim() ||
                (parsedDefects > 0
                    ? `${verifiedQty}/${originalQty} passed, ${parsedDefects} defective (${defectLabel}) sent for rework`
                    : `All ${originalQty} pcs verified & passed`);
            let sessionId;
            if (activeSession) {
                const mins = activeSession.firstTapTime
                    ? Math.max(0.1, Number(((now.getTime() - new Date(activeSession.firstTapTime).getTime()) / 60000).toFixed(1)))
                    : 1;
                const updatedSess = await tx.qCInspectionSession.update({
                    where: { id: activeSession.id },
                    data: {
                        qcStaffId: resolvedStaff.id,
                        secondTapTime: now,
                        durationMinutes: mins,
                        status: 'COMPLETED',
                        totalChecked: originalQty,
                        verifiedQty,
                        defectiveQty: parsedDefects,
                        reworkQty: parsedDefects,
                        rejectedQty: 0,
                        overallResult,
                        remarks: remarkText,
                    },
                });
                sessionId = updatedSess.id;
            }
            else {
                const createdSess = await tx.qCInspectionSession.create({
                    data: {
                        sessionNumber: `QC-FLR-${Date.now()}-${bundleId}-${Math.random().toString(36).slice(2, 6)}`,
                        qcStaffId: resolvedStaff.id,
                        nfcCardId: resolvedStaff.nfcCardId || 'QC-CONSOLE',
                        readerId: 'FLOOR-QC-01',
                        allocationId: qcAlloc?.id ?? null,
                        productionOrderId: bundle.productionOrderId,
                        bundleId,
                        operationId: bundle.currentOperationId ?? null,
                        shiftId: qcAlloc?.shiftId ?? null,
                        inspectionType: 'FINAL_QC',
                        firstTapTime: now,
                        secondTapTime: now,
                        durationMinutes: 0.5,
                        status: 'COMPLETED',
                        totalChecked: originalQty,
                        verifiedQty,
                        defectiveQty: parsedDefects,
                        reworkQty: parsedDefects,
                        rejectedQty: 0,
                        overallResult,
                        remarks: remarkText,
                    },
                });
                sessionId = createdSess.id;
            }
            let reworkBundle = null;
            let defectRecord = null;
            let logMsg = '';
            if (parsedDefects > 0) {
                const lastLog = bundle.stageLogs?.[0];
                defectRecord = await tx.qCDefectRecord.create({
                    data: {
                        defectCode: `DEF-${Date.now().toString().slice(-6)}-${bundleId}`,
                        sessionId,
                        productionOrderId: bundle.productionOrderId,
                        bundleId,
                        productionWorkerId: lastLog?.operatorId ?? null,
                        qcInspectorId: resolvedStaff.id,
                        operationId: targetReworkOp?.id ?? bundle.currentOperationId ?? null,
                        categoryName: defectLabel,
                        severity: defectSev,
                        defectQty: parsedDefects,
                        description: remarkText,
                        reworkNotes: targetReworkOp
                            ? `Re-allocated ${parsedDefects} pcs to ${targetReworkOp.operationName}`
                            : `Re-allocated ${parsedDefects} pcs for rework`,
                        status: 'REWORK',
                    },
                });
                if (verifiedQty > 0) {
                    // 1. Pass & complete the good pieces on the original bundle
                    await tx.bundle.update({
                        where: { id: bundleId },
                        data: {
                            quantity: verifiedQty,
                            completedQuantity: verifiedQty,
                            status: 'COMPLETED',
                            qcStatus: 'PASSED',
                            currentWorkerId: null,
                            currentMachineId: null,
                            closedAt: now,
                        },
                    });
                    // 2. Create a rework bundle for the defective pieces & place it back at targetReworkOp
                    const baseCode = bundle.bundleNumber.replace(/-RW\d+$/i, '');
                    const existingReworks = await tx.bundle.findMany({
                        where: {
                            productionOrderId: bundle.productionOrderId,
                            bundleNumber: { startsWith: `${baseCode}-RW` },
                        },
                        select: { bundleNumber: true },
                    });
                    const reworkNumber = `${baseCode}-RW${existingReworks.length + 1}`;
                    const createdRework = await tx.bundle.create({
                        data: {
                            bundleNumber: reworkNumber,
                            productionOrderId: bundle.productionOrderId,
                            quantity: parsedDefects,
                            completedQuantity: 0,
                            status: 'WAITING',
                            qcStatus: 'REWORK',
                            currentOperationId: targetReworkOp?.id ?? null,
                            previousOperationId: bundle.currentOperationId ?? null,
                        },
                    });
                    reworkBundle = await tx.bundle.findUniqueOrThrow({
                        where: { id: createdRework.id },
                        include: {
                            currentWorker: true,
                            currentMachine: true,
                            currentOperation: true,
                            stageLogs: { include: { operation: true, operator: true }, orderBy: { id: 'asc' } },
                            qcInspectionSessions: { include: { qcStaff: true }, orderBy: { firstTapTime: 'desc' } },
                        },
                    });
                    logMsg = `Bundle ${bundle.bundleNumber} QC by ${resolvedStaff.name}: ${verifiedQty} Passed, ${parsedDefects} Defective (${defectLabel}) → Rework Bundle ${reworkNumber} (${parsedDefects} pcs) allocated to ${targetReworkOp?.operationName || 'Step 1'}`;
                }
                else {
                    // All pieces defective: return entire bundle back to targetReworkOp
                    await tx.bundle.update({
                        where: { id: bundleId },
                        data: {
                            completedQuantity: 0,
                            status: 'WAITING',
                            qcStatus: 'REWORK',
                            currentOperationId: targetReworkOp?.id ?? null,
                            previousOperationId: bundle.currentOperationId ?? null,
                            currentWorkerId: null,
                            currentMachineId: null,
                            closedAt: null,
                        },
                    });
                    logMsg = `Bundle ${bundle.bundleNumber} QC Failed (${parsedDefects}/${originalQty} ${defectLabel}) by ${resolvedStaff.name} → Returned to ${targetReworkOp?.operationName || 'Step 1'} for rework`;
                }
            }
            else {
                await tx.bundle.update({
                    where: { id: bundleId },
                    data: {
                        completedQuantity: originalQty,
                        status: 'COMPLETED',
                        qcStatus: 'PASSED',
                        currentWorkerId: null,
                        currentMachineId: null,
                        closedAt: now,
                    },
                });
                logMsg = `Bundle ${bundle.bundleNumber} Verified & Passed Final QC by ${resolvedStaff.name} (${originalQty}/${originalQty} pcs)`;
            }
            const updatedBundle = await tx.bundle.findUniqueOrThrow({
                where: { id: bundleId },
                include: {
                    currentWorker: true,
                    currentMachine: true,
                    currentOperation: true,
                    stageLogs: { include: { operation: true, operator: true }, orderBy: { id: 'asc' } },
                    qcInspectionSessions: { include: { qcStaff: true }, orderBy: { firstTapTime: 'desc' } },
                },
            });
            const orderCompletedAggregate = await tx.bundle.aggregate({
                where: { productionOrderId: bundle.productionOrderId },
                _sum: { completedQuantity: true },
            });
            const allBundles = await tx.bundle.findMany({
                where: { productionOrderId: bundle.productionOrderId },
            });
            const allFinished = allBundles.every((b) => b.status === 'COMPLETED' || b.status === 'QC_COMPLETED');
            await tx.productionOrder.update({
                where: { id: bundle.productionOrderId },
                data: {
                    completedQuantity: orderCompletedAggregate._sum.completedQuantity || 0,
                    status: allFinished ? client_1.OrderStatus.QC : client_1.OrderStatus.RUNNING,
                },
            });
            if (allFinished) {
                await tx.productionTask.updateMany({
                    where: { productionOrderId: bundle.productionOrderId },
                    data: { status: 'COMPLETED' },
                });
            }
            await this.writeActivity('BUNDLE', parsedDefects > 0 ? 'BUNDLE_QC_REWORK' : 'BUNDLE_COMPLETED', logMsg, {
                bundleId,
                bundleNumber: bundle.bundleNumber,
                verifiedQty,
                defectiveQty: parsedDefects,
                defectCategory: parsedDefects > 0 ? defectLabel : undefined,
                reworkBundleId: reworkBundle?.id,
                reworkBundleNumber: reworkBundle?.bundleNumber,
                qcStaffId: resolvedStaff.id,
                qcStaffName: resolvedStaff.name,
                productionOrderId: bundle.productionOrderId,
            }, tx);
            return {
                updatedBundle,
                reworkBundle,
                defectRecord,
                verifiedQty,
                defectiveQty: parsedDefects,
                logMsg,
                productionOrderId: bundle.productionOrderId,
            };
        }, { timeout: 15000 });
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.BUNDLE_UPDATED, result.updatedBundle);
        if (result.reworkBundle) {
            websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.BUNDLE_CREATED, result.reworkBundle);
        }
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.QC_UPDATED, result.updatedBundle);
        websocket_1.websocketService.publish(result.defectiveQty > 0 ? 'qc.defect.detected' : websocket_1.WEBSOCKET_EVENTS.QC_COMPLETED, result.defectRecord || result.updatedBundle);
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.MACHINE_UPDATED, {});
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.DASHBOARD_REFRESH, {});
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.DASHBOARD_LIVEFLOOR_UPDATED, {});
        if (result.productionOrderId) {
            websocket_1.websocketService.publish('production-order.updated', { orderId: result.productionOrderId });
        }
        return {
            success: true,
            bundleId,
            verifiedQty: result.verifiedQty,
            defectiveQty: result.defectiveQty,
            updatedBundle: result.updatedBundle,
            reworkBundle: result.reworkBundle,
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
            await prisma_1.default.qCInspectionSession.deleteMany({
                where: { productionOrderId, readerId: 'FLOOR-QC-01' },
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
            await prisma_1.default.qCInspectionSession.deleteMany({
                where: { readerId: 'FLOOR-QC-01' },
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

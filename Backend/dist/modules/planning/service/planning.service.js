"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.planningService = exports.PlanningService = void 0;
const prisma_1 = __importDefault(require("../../../config/prisma"));
const client_1 = require("@prisma/client");
const resource_availability_service_1 = require("./resource-availability.service");
const assignment_service_1 = require("../../assignment/service/assignment.service");
const websocket_1 = require("../../websocket");
class PlanningService {
    async generateUniqueTaskIds(tx, count) {
        const prefix = `TSK-${new Date().getFullYear()}${(new Date().getMonth() + 1).toString().padStart(2, '0')}-`;
        const existing = await tx.productionTask.findMany({
            where: { taskId: { startsWith: prefix } },
            select: { taskId: true }
        });
        const existingSet = new Set(existing.map((t) => t.taskId));
        const maxTask = await tx.productionTask.findFirst({ orderBy: { id: 'desc' }, select: { id: true } });
        let nextId = (maxTask?.id || 0) + 1;
        const taskIds = [];
        for (let i = 0; i < count; i++) {
            for (let attempt = 0; attempt < 50; attempt++) {
                const taskIdStr = `${prefix}${nextId.toString().padStart(4, '0')}`;
                nextId++;
                if (!existingSet.has(taskIdStr)) {
                    existingSet.add(taskIdStr);
                    taskIds.push(taskIdStr);
                    break;
                }
            }
        }
        if (taskIds.length !== count)
            throw new Error("Could not generate unique task IDs, please retry");
        return taskIds;
    }
    async generateUniqueBundleNumbers(tx, orderNumber, count) {
        const existing = await tx.bundle.findMany({
            where: { productionOrder: { orderNumber } },
            select: { bundleNumber: true }
        });
        const existingSet = new Set(existing.map((b) => b.bundleNumber));
        let currentCount = existing.length;
        const bundleNumbers = [];
        for (let i = 0; i < count; i++) {
            for (let attempt = 0; attempt < 50; attempt++) {
                currentCount++;
                const bundleNumber = `${orderNumber}-B${currentCount.toString().padStart(3, '0')}`;
                if (!existingSet.has(bundleNumber)) {
                    existingSet.add(bundleNumber);
                    bundleNumbers.push(bundleNumber);
                    break;
                }
            }
        }
        if (bundleNumbers.length !== count)
            throw new Error("Could not generate a unique bundle number, please retry");
        return bundleNumbers;
    }
    async getDashboardMetrics() {
        const totalOrders = await prisma_1.default.productionOrder.count();
        const activeOrders = await prisma_1.default.productionOrder.count({ where: { status: "IN_PROGRESS" } });
        const completedOrders = await prisma_1.default.productionOrder.count({ where: { status: "COMPLETED" } });
        const activeBundles = await prisma_1.default.bundle.count({ where: { status: "IN_PROGRESS" } });
        const waitingBundles = await prisma_1.default.bundle.count({ where: { status: "WAITING" } });
        const totalWorkers = await prisma_1.default.worker.count({ where: { status: "ACTIVE" } });
        const busyWorkers = (await prisma_1.default.assignment.groupBy({
            by: ["workerId"],
            where: { status: "ACTIVE" }
        })).length;
        const totalMachines = await prisma_1.default.machine.count({ where: { status: "ACTIVE" } });
        const busyMachines = (await prisma_1.default.assignment.groupBy({
            by: ["machineId"],
            where: { status: "ACTIVE" }
        })).length;
        const pendingTasks = await prisma_1.default.productionTask.count({
            where: { status: { in: ["CREATED", "PLANNED"] } }
        });
        return {
            orders: { total: totalOrders, active: activeOrders, completed: completedOrders },
            bundles: { active: activeBundles, waiting: waitingBundles },
            workers: { total: totalWorkers, busy: busyWorkers, available: totalWorkers - busyWorkers },
            machines: { total: totalMachines, busy: busyMachines, available: totalMachines - busyMachines },
            tasks: { pending: pendingTasks }
        };
    }
    async getAllTasks(filter) {
        return prisma_1.default.productionTask.findMany({
            where: {
                ...(filter?.shiftId ? { shiftId: filter.shiftId } : {}),
                ...(filter?.productionOrderId ? { productionOrderId: filter.productionOrderId } : {}),
            },
            include: {
                productionOrder: true,
                operation: true,
                department: true,
                machine: true,
                worker: true,
                shift: true,
            },
            orderBy: [{ shiftId: "asc" }, { priority: "desc" }, { sequenceOrder: "asc" }],
        });
    }
    async getTaskById(id) {
        return prisma_1.default.productionTask.findUnique({
            where: { id },
            include: {
                productionOrder: true,
                operation: true,
                department: true,
                machine: true,
                worker: true,
                shift: true,
            },
        });
    }
    async createTask(data) {
        const created = await prisma_1.default.$transaction(async (tx) => {
            const [taskId] = await this.generateUniqueTaskIds(tx, 1);
            return tx.productionTask.create({
                data: {
                    ...data,
                    taskId,
                },
                include: {
                    productionOrder: true,
                    operation: true,
                },
            });
        });
        websocket_1.websocketService.publish("task.updated", created);
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.ASSIGNMENT_CREATED, created);
        websocket_1.websocketService.publish("production-order.updated", { orderId: created.productionOrderId });
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.DASHBOARD_REFRESH, {});
        return created;
    }
    async updateTask(id, data) {
        if (data.status) {
            const task = await prisma_1.default.productionTask.findUnique({ where: { id } });
            if (!task)
                throw new Error("Task not found");
            const allowedTransitions = {
                'CREATED': ['PLANNED', 'ASSIGNED'],
                'PLANNED': ['ASSIGNED', 'CREATED'],
                'ASSIGNED': ['ACCEPTED', 'RUNNING', 'PLANNED'],
                'ACCEPTED': ['RUNNING', 'ASSIGNED'],
                'RUNNING': ['COMPLETED', 'ASSIGNED', 'QC', 'ACCEPTED'],
                'COMPLETED': ['QC', 'TRANSFERRED', 'CLOSED'],
                'QC': ['COMPLETED', 'TRANSFERRED', 'RUNNING'],
                'TRANSFERRED': ['CLOSED'],
                'CLOSED': []
            };
            if (task.status !== data.status) {
                const allowed = allowedTransitions[task.status] || [];
                if (!allowed.includes(data.status)) {
                    throw new Error(`Invalid status transition from ${task.status} to ${data.status}`);
                }
            }
        }
        const updated = await prisma_1.default.productionTask.update({
            where: { id },
            data,
        });
        websocket_1.websocketService.publish("task.updated", updated);
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.ASSIGNMENT_UPDATED, updated);
        websocket_1.websocketService.publish("production-order.updated", { orderId: updated.productionOrderId });
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.DASHBOARD_REFRESH, {});
        return updated;
    }
    async getResourceAvailability(shiftId) {
        const workers = await resource_availability_service_1.resourceAvailabilityService.getAvailableWorkers({ shiftId });
        const machines = await resource_availability_service_1.resourceAvailabilityService.getAvailableMachines({ shiftId });
        return { workers, machines };
    }
    async runAutoScheduler(taskId) {
        const task = await prisma_1.default.productionTask.findUnique({
            where: { id: taskId },
            include: { operation: true }
        });
        if (!task)
            throw new Error("Task not found");
        const availableMachines = await resource_availability_service_1.resourceAvailabilityService.getAvailableMachines({
            departmentId: task.departmentId,
            operationId: task.operationId
        });
        const availableWorkers = await resource_availability_service_1.resourceAvailabilityService.getAvailableWorkers({
            departmentId: task.departmentId,
            requiredSkillId: task.operation.requiredSkillId
        });
        // Score workers based on grade, skills, and current load
        const scoredWorkers = availableWorkers.map(w => {
            let score = 0;
            // Base score from grade (A=4, B=3, C=2, D=1)
            const gradeScore = 5 - w.grade.priority;
            score += gradeScore * 10;
            // Skill match
            const hasRequiredSkill = w.skills.some(s => s.skillId === task.operation.requiredSkillId);
            if (hasRequiredSkill)
                score += 50;
            return { worker: w, score };
        }).sort((a, b) => b.score - a.score);
        const bestWorker = scoredWorkers[0]?.worker || null;
        let skillMatch = 0;
        let efficiency = 0;
        if (bestWorker) {
            skillMatch = bestWorker.skills.some(s => s.skillId === task.operation.requiredSkillId) ? 100 : 75;
            efficiency = Math.max(50, 100 - (bestWorker.grade.priority * 5));
        }
        const estimatedMinutes = task.estimatedTime;
        const now = new Date();
        const scheduledStart = now;
        const scheduledEnd = new Date(now.getTime() + estimatedMinutes * 60000);
        return {
            taskId: task.id,
            recommendedMachine: availableMachines[0] || null,
            recommendedWorker: bestWorker,
            skillMatch,
            efficiency,
            scheduledStart,
            scheduledEnd,
            estimatedCompletionTime: `${Math.ceil(estimatedMinutes / 60)}h ${estimatedMinutes % 60}m`
        };
    }
    async publishPlan(data) {
        let tagUpdatesToPerform = [];
        const result = await prisma_1.default.$transaction(async (tx) => {
            const order = await tx.productionOrder.findUnique({
                where: { id: data.productionOrderId },
                include: { bundles: true }
            });
            if (!order)
                throw new Error("Production order not found");
            // 1. Generate or Regenerate Bundles if requested
            const newBundles = [];
            const existingBundles = order.bundles || [];
            const hasExistingBundles = existingBundles.length > 0;
            const requestedCount = data.bundles?.length || 0;
            const requestedFirstQty = requestedCount > 0 ? Math.max(1, Math.floor(data.bundles[0].quantity)) : 0;
            const bundlesChanged = hasExistingBundles &&
                requestedCount > 0 &&
                (existingBundles.length !== requestedCount || existingBundles[0]?.quantity !== requestedFirstQty);
            if (bundlesChanged) {
                const hasCompletedBundle = existingBundles.some((b) => b.status === "COMPLETED" || b.status === "QC_COMPLETED");
                if (hasCompletedBundle) {
                    throw new Error("Cannot change bundle segregation after bundles have been completed. Existing completed bundles must be preserved.");
                }
                const oldBundleIds = existingBundles.map((b) => b.id);
                await tx.bundleTagAssignment.updateMany({
                    where: { bundleId: { in: oldBundleIds } },
                    data: { status: "AVAILABLE", bundleId: null, assignedAt: null },
                });
                await tx.bundleStageLog.deleteMany({ where: { bundleId: { in: oldBundleIds } } });
                await tx.qCCheckLog.deleteMany({ where: { bundleId: { in: oldBundleIds } } });
                await tx.qCInspectionSession.deleteMany({ where: { bundleId: { in: oldBundleIds } } });
                await tx.bundle.deleteMany({ where: { productionOrderId: order.id } });
            }
            if ((!hasExistingBundles || bundlesChanged) && data.bundles && data.bundles.length > 0) {
                const availableTags = await tx.bundleTagAssignment.findMany({
                    where: { status: "AVAILABLE" },
                    take: data.bundles.length,
                    orderBy: { tagCode: 'asc' }
                });
                const bundleNumbers = await this.generateUniqueBundleNumbers(tx, order.orderNumber, data.bundles.length);
                let bundleIdx = 0;
                const firstOpId = data.operations?.[0] || null;
                const firstAssignment = (data.assignments && firstOpId)
                    ? data.assignments.find(a => a.operationId === firstOpId) || data.assignments[0]
                    : data.assignments?.[0];
                const CHUNK_SIZE = 100;
                for (let i = 0; i < data.bundles.length; i += CHUNK_SIZE) {
                    const chunkBundles = data.bundles.slice(i, i + CHUNK_SIZE);
                    const chunkTags = availableTags.slice(i, i + CHUNK_SIZE);
                    const createdChunk = await tx.bundle.createManyAndReturn({
                        data: chunkBundles.map(b => {
                            const bundleNumber = bundleNumbers[bundleIdx++];
                            return {
                                bundleNumber,
                                productionOrderId: order.id,
                                quantity: Math.max(1, Math.floor(b.quantity)),
                                status: "CREATED",
                                currentOperationId: firstOpId,
                                currentMachineId: null,
                                currentWorkerId: null
                            };
                        })
                    });
                    newBundles.push(...createdChunk);
                    createdChunk.forEach((bundle, idx) => {
                        if (chunkTags[idx]) {
                            tagUpdatesToPerform.push({
                                tagId: chunkTags[idx].id,
                                bundleId: bundle.id
                            });
                        }
                    });
                }
            }
            // 2. Create Assignments (Activate for IoT) with safety
            let defaultShiftId = undefined;
            if (data.assignments && data.assignments.some(a => !a.shiftId)) {
                const activeShift = await tx.shift.findFirst({ where: { status: "ACTIVE" } });
                if (activeShift) {
                    defaultShiftId = activeShift.id;
                }
                else {
                    throw new Error("No shift specified and no active shift found — please select a shift");
                }
            }
            const createdAssignments = [];
            if (data.assignments && data.assignments.length > 0) {
                const seenPlanWorkers = new Set();
                for (const a of data.assignments) {
                    if (a.workerId) {
                        const wId = Number(a.workerId);
                        if (seenPlanWorkers.has(wId)) {
                            throw new Error(`Worker #${wId} cannot be assigned to multiple operations or machines at the same time.`);
                        }
                        seenPlanWorkers.add(wId);
                    }
                }
                const machineIds = data.assignments.map(a => a.machineId);
                const workerIds = data.assignments.map(a => a.workerId);
                const machineUpdates = data.assignments.map(a => tx.assignment.updateMany({
                    where: { machineId: a.machineId, shiftId: a.shiftId || defaultShiftId, status: 'ACTIVE' },
                    data: { status: 'COMPLETED', releasedAt: new Date() }
                }));
                await Promise.all([
                    ...machineUpdates,
                    tx.assignment.updateMany({
                        where: { workerId: { in: workerIds }, status: 'ACTIVE' },
                        data: { status: 'COMPLETED', releasedAt: new Date() }
                    })
                ]);
                const validAssignments = data.assignments.filter(a => a.roomId !== undefined && a.rowIndex !== undefined && a.positionIndex !== undefined);
                if (validAssignments.length > 0) {
                    // Deduplicate to ensure no seat is claimed twice and no machine is moved twice
                    const machineMap = new Map();
                    for (const a of validAssignments) {
                        machineMap.set(a.machineId, a);
                    }
                    const seatMap = new Map();
                    const conflicts = [];
                    for (const a of Array.from(machineMap.values())) {
                        const seatKey = `${a.roomId}-${a.rowIndex}-${a.positionIndex}`;
                        if (seatMap.has(seatKey)) {
                            conflicts.push(seatMap.get(seatKey).machineId);
                            conflicts.push(a.machineId);
                        }
                        seatMap.set(seatKey, a);
                    }
                    if (conflicts.length > 0) {
                        const uniqueConflicts = [...new Set(conflicts)];
                        throw new Error(`Seat conflict detected: Multiple machines assigned to the same position (Machine IDs: ${uniqueConflicts.join(', ')}).`);
                    }
                    // We only care about the latest intended location for each seat
                    const finalUpdates = Array.from(seatMap.values());
                    const clearPromises = finalUpdates.map(a => tx.machine.updateMany({
                        where: {
                            roomId: a.roomId,
                            rowIndex: a.rowIndex,
                            positionIndex: a.positionIndex
                        },
                        data: {
                            roomId: null,
                            rowIndex: null,
                            positionIndex: null
                        }
                    }));
                    await Promise.all(clearPromises);
                    const machineUpdatePromises = finalUpdates.map(a => tx.machine.update({
                        where: { id: a.machineId },
                        data: { roomId: a.roomId, rowIndex: a.rowIndex, positionIndex: a.positionIndex }
                    }));
                    await Promise.all(machineUpdatePromises);
                }
                const assignmentData = data.assignments.map(a => ({
                    operationId: a.operationId,
                    workerId: a.workerId,
                    machineId: a.machineId,
                    shiftId: a.shiftId || defaultShiftId,
                    status: "ACTIVE",
                    assignedBy: "System Planner"
                }));
                // Validate all assignments in bulk to prevent N+1 query performance bottleneck
                await (0, assignment_service_1.validateAssignmentInputBulk)(tx, assignmentData);
                await tx.assignment.createMany({ data: assignmentData });
                // Prisma doesn't return created records for createMany in older versions, so we just add the count
                createdAssignments.push(...assignmentData);
            }
            // 2.5 Create Production Tasks for the Planning Board
            if (data.operations && data.operations.length > 0) {
                const defaultDept = await tx.department.findFirst();
                const deptId = defaultDept?.id || 1;
                // Prevent duplicate tasks: clean up previous unstarted tasks for this order in the planned shift(s)
                const targetShiftIds = [...new Set(data.assignments.map(a => a.shiftId || defaultShiftId))];
                if (targetShiftIds.length > 0) {
                    await tx.productionTask.deleteMany({
                        where: {
                            productionOrderId: order.id,
                            shiftId: { in: targetShiftIds },
                            status: { in: ['CREATED', 'PLANNED', 'ASSIGNED'] }
                        }
                    });
                }
                let totalTasksNeeded = 0;
                data.operations.forEach(opId => {
                    const assignmentsForOp = data.assignments.filter(a => a.operationId === opId);
                    totalTasksNeeded += Math.max(1, assignmentsForOp.length);
                });
                const generatedTaskIds = await this.generateUniqueTaskIds(tx, totalTasksNeeded);
                let idIndex = 0;
                const ops = await tx.operation.findMany({ where: { id: { in: data.operations } } });
                const opMap = new Map(ops.map((o) => [o.id, o]));
                const taskData = [];
                for (const opId of data.operations) {
                    const opOrderObj = data.operationOrder?.find(o => o.operationId === opId);
                    const seqOrder = opOrderObj ? opOrderObj.stepOrder : 0;
                    const assignmentsForOp = data.assignments.filter(a => a.operationId === opId);
                    const op = opMap.get(opId);
                    const actualDeptId = op?.departmentId || deptId;
                    const estimatedTime = op ? Math.ceil(order.plannedQuantity * op.standardMinuteValue) : 60;
                    if (assignmentsForOp.length > 0) {
                        for (const assignment of assignmentsForOp) {
                            const taskId = generatedTaskIds[idIndex++];
                            const splitQuantity = Math.max(1, Math.ceil(order.plannedQuantity / assignmentsForOp.length));
                            const splitTime = Math.max(1, Math.ceil(estimatedTime / assignmentsForOp.length));
                            taskData.push({
                                taskId,
                                productionOrderId: order.id,
                                operationId: opId,
                                departmentId: actualDeptId,
                                machineId: assignment.machineId,
                                workerId: assignment.workerId,
                                shiftId: assignment.shiftId || defaultShiftId,
                                targetQuantity: splitQuantity,
                                estimatedTime: splitTime,
                                sequenceOrder: seqOrder,
                                status: "ASSIGNED",
                                priority: order.priority
                            });
                        }
                    }
                    else {
                        const taskId = generatedTaskIds[idIndex++];
                        const fallbackShiftId = (data.assignments && data.assignments[0]?.shiftId) || defaultShiftId || null;
                        taskData.push({
                            taskId,
                            productionOrderId: order.id,
                            operationId: opId,
                            departmentId: actualDeptId,
                            shiftId: fallbackShiftId,
                            targetQuantity: order.plannedQuantity,
                            estimatedTime,
                            sequenceOrder: seqOrder,
                            status: "PLANNED",
                            priority: order.priority
                        });
                    }
                }
                if (taskData.length > 0) {
                    await tx.productionTask.createMany({ data: taskData });
                }
            }
            // 2.6 (Removed: displayOrder update on Operation is no longer needed since sequenceOrder is per-task)
            // 3. Mark Production Order as READY_FOR_PRODUCTION if not already running or closed
            const isAlreadyRunning = order.status === client_1.OrderStatus.RUNNING || order.status === client_1.OrderStatus.IN_PROGRESS || order.status === 'RUNNING' || order.status === 'IN_PROGRESS';
            if (order.status !== client_1.OrderStatus.COMPLETED && order.status !== client_1.OrderStatus.CLOSED && !isAlreadyRunning) {
                await tx.productionOrder.update({
                    where: { id: order.id },
                    data: { status: client_1.OrderStatus.READY_FOR_PRODUCTION }
                });
            }
            // 4. Update tags inside transaction
            if (tagUpdatesToPerform.length > 0) {
                const CHUNK_SIZE = 100;
                for (let i = 0; i < tagUpdatesToPerform.length; i += CHUNK_SIZE) {
                    const chunk = tagUpdatesToPerform.slice(i, i + CHUNK_SIZE);
                    await Promise.all(chunk.map(update => tx.bundleTagAssignment.update({
                        where: { id: update.tagId },
                        data: {
                            bundleId: update.bundleId,
                            status: "ASSIGNED",
                            assignedAt: new Date(),
                            releasedAt: null,
                            assignedBy: "System Planner"
                        }
                    })));
                }
            }
            return {
                success: true,
                message: "Plan published successfully to IoT terminals",
                bundlesCreated: newBundles.length,
                assignmentsCreated: createdAssignments.length,
                createdAssignments: createdAssignments
            };
        }, { timeout: 90000, maxWait: 15000 })
            .catch((error) => {
            if (error.code === 'P2034') {
                throw new Error("Transaction conflict occurred. Please retry.");
            }
            throw error;
        });
        if (result.createdAssignments && result.createdAssignments.length > 0) {
            result.createdAssignments.forEach((assignment) => {
                websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.ASSIGNMENT_CREATED, assignment);
            });
            // Remove it from the final result sent to the client to save bandwidth
            delete result.createdAssignments;
        }
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.MACHINE_UPDATED, {});
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.BUNDLE_UPDATED, {});
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.ATTENDANCE_UPDATED, {});
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.DASHBOARD_REFRESH, {});
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.DASHBOARD_LIVEFLOOR_UPDATED, {});
        websocket_1.websocketService.publish("production-order.updated", { orderId: data.productionOrderId });
        return result;
    }
    async getHistory() {
        return prisma_1.default.bundleStageLog.findMany({
            include: {
                bundle: {
                    include: { productionOrder: true }
                },
                tag: true,
                operation: true,
                operator: true,
            },
            orderBy: { createdAt: "desc" },
            take: 100
        });
    }
    /** Phase 3 — Per-operation live bundle tracker */
    async getOpenBundlesForOperation(operationId) {
        const openLogs = await prisma_1.default.bundleStageLog.findMany({
            where: { operationId, outTime: null },
            include: {
                bundle: {
                    include: {
                        productionOrder: true,
                        tagAssignments: { where: { status: 'ASSIGNED' }, take: 1 },
                    }
                },
                tag: true,
                operator: true,
            },
            orderBy: { inTime: 'asc' },
        });
        return openLogs;
    }
    async getTerminals() {
        return prisma_1.default.terminal.findMany({
            where: { status: 'ACTIVE' },
            orderBy: { terminalCode: 'asc' }
        });
    }
}
exports.PlanningService = PlanningService;
exports.planningService = new PlanningService();

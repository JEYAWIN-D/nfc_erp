"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.planningService = exports.PlanningService = void 0;
const prisma_1 = __importDefault(require("../../../config/prisma"));
const resource_availability_service_1 = require("./resource-availability.service");
const assignment_service_1 = require("../../assignment/service/assignment.service");
const websocket_1 = require("../../websocket");
const iot_command_service_1 = require("../../iot/service/iot-command.service");
class PlanningService {
    async generateUniqueTaskIds(tx, count) {
        const maxTask = await tx.productionTask.findFirst({ orderBy: { id: 'desc' } });
        let nextId = (maxTask?.id || 0) + 1;
        const taskIds = [];
        for (let i = 0; i < count; i++) {
            for (let attempt = 0; attempt < 5; attempt++) {
                const taskIdStr = `TSK-${new Date().getFullYear()}${(new Date().getMonth() + 1).toString().padStart(2, '0')}-${nextId.toString().padStart(4, '0')}`;
                const exists = await tx.productionTask.findUnique({ where: { taskId: taskIdStr } });
                if (!exists) {
                    taskIds.push(taskIdStr);
                    nextId++;
                    break;
                }
                else {
                    nextId++;
                }
            }
        }
        if (taskIds.length !== count)
            throw new Error("Could not generate unique task IDs, please retry");
        return taskIds;
    }
    async generateUniqueBundleNumbers(tx, orderNumber, count) {
        let currentCount = await tx.bundle.count({ where: { productionOrder: { orderNumber } } });
        const bundleNumbers = [];
        for (let i = 0; i < count; i++) {
            let found = false;
            for (let attempt = 0; attempt < 10; attempt++) {
                currentCount++;
                const bundleNumber = `${orderNumber}-B${currentCount.toString().padStart(3, '0')}`;
                const exists = await tx.bundle.findUnique({ where: { bundleNumber } });
                if (!exists) {
                    bundleNumbers.push(bundleNumber);
                    found = true;
                    break;
                }
            }
            if (!found)
                throw new Error("Could not generate a unique bundle number, please retry");
        }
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
    async getAllTasks() {
        return prisma_1.default.productionTask.findMany({
            include: {
                productionOrder: true,
                operation: true,
                department: true,
                machine: true,
                worker: true,
            },
            orderBy: { priority: "desc" },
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
            },
        });
    }
    async createTask(data) {
        return prisma_1.default.$transaction(async (tx) => {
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
                'RUNNING': ['COMPLETED', 'ASSIGNED', 'ACCEPTED'],
                'COMPLETED': ['CLOSED'],
                'CLOSED': []
            };
            if (task.status !== data.status) {
                const allowed = allowedTransitions[task.status] || [];
                if (!allowed.includes(data.status)) {
                    throw new Error(`Invalid status transition from ${task.status} to ${data.status}`);
                }
            }
        }
        return prisma_1.default.productionTask.update({
            where: { id },
            data,
        });
    }
    async getResourceAvailability() {
        const workers = await resource_availability_service_1.resourceAvailabilityService.getAvailableWorkers();
        const machines = await resource_availability_service_1.resourceAvailabilityService.getAvailableMachines();
        const workstations = await resource_availability_service_1.resourceAvailabilityService.getAvailableWorkstations();
        return { workers, machines, workstations };
    }
    async getAvailableWorkstations(filters) {
        return await resource_availability_service_1.resourceAvailabilityService.getAvailableWorkstations(filters);
    }
    async validateAllocations(data) {
        return await resource_availability_service_1.resourceAvailabilityService.validateMultiProjectAllocations(data.productionOrderId, data.assignments, data.shiftId);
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
        // Validate resource allocation against multi-project constraints
        if (data.assignments && data.assignments.length > 0) {
            const validation = await resource_availability_service_1.resourceAvailabilityService.validateMultiProjectAllocations(data.productionOrderId, data.assignments, data.assignments[0]?.shiftId);
            if (!validation.isValid) {
                throw new Error(`Resource Conflict Detected:\n• ${validation.conflicts.join('\n• ')}`);
            }
        }
        let tagUpdatesToPerform = [];
        const result = await prisma_1.default.$transaction(async (tx) => {
            const order = await tx.productionOrder.findUnique({
                where: { id: data.productionOrderId },
                include: { bundles: true }
            });
            if (!order)
                throw new Error("Production order not found");
            // 1. Generate Bundles if requested
            const newBundles = [];
            if (data.bundles && data.bundles.length > 0) {
                let availableTags = await tx.bundleTagAssignment.findMany({
                    where: { status: "AVAILABLE" },
                    take: data.bundles.length,
                    orderBy: { tagCode: 'asc' }
                });
                if (availableTags.length < data.bundles.length) {
                    const needed = data.bundles.length - availableTags.length;
                    const maxTag = await tx.bundleTagAssignment.findFirst({ orderBy: { id: 'desc' } });
                    let nextNum = (maxTag?.id || 0) + 1;
                    const tagsToCreate = [];
                    for (let i = 0; i < Math.max(needed, 100); i++) {
                        tagsToCreate.push({
                            tagCode: `NFC-TAG-${String(nextNum++).padStart(4, '0')}`,
                            status: "AVAILABLE"
                        });
                    }
                    await tx.bundleTagAssignment.createMany({
                        data: tagsToCreate,
                        skipDuplicates: true
                    });
                    availableTags = await tx.bundleTagAssignment.findMany({
                        where: { status: "AVAILABLE" },
                        take: data.bundles.length,
                        orderBy: { tagCode: 'asc' }
                    });
                }
                const bundleNumbers = await this.generateUniqueBundleNumbers(tx, order.orderNumber, data.bundles.length);
                let bundleIdx = 0;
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
                                status: "CREATED"
                            };
                        })
                    });
                    newBundles.push(...createdChunk);
                    tagUpdatesToPerform.push(...createdChunk.map((bundle, idx) => ({
                        tagId: chunkTags[idx].id,
                        bundleId: bundle.id
                    })));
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
                let totalTasksNeeded = 0;
                data.operations.forEach(opId => {
                    const assignmentsForOp = data.assignments.filter(a => a.operationId === opId);
                    totalTasksNeeded += Math.max(1, assignmentsForOp.length);
                });
                const generatedTaskIds = await this.generateUniqueTaskIds(tx, totalTasksNeeded);
                let idIndex = 0;
                const taskData = [];
                for (const opId of data.operations) {
                    const assignmentsForOp = data.assignments.filter(a => a.operationId === opId);
                    const op = await tx.operation.findUnique({ where: { id: opId } });
                    const actualDeptId = op?.departmentId || deptId;
                    const estimatedTime = op ? Math.ceil(order.plannedQuantity * op.standardMinuteValue) : 60;
                    if (assignmentsForOp.length > 0) {
                        for (const assignment of assignmentsForOp) {
                            const taskId = generatedTaskIds[idIndex++];
                            const splitQuantity = Math.max(1, Math.ceil(order.plannedQuantity / assignmentsForOp.length));
                            const splitTime = Math.max(1, Math.ceil(estimatedTime / assignmentsForOp.length));
                            // Resolve workstationId: use explicit assignment or find station where machine is currently installed
                            let workstationId = assignment.workstationId || null;
                            if (!workstationId && assignment.machineId) {
                                const ws = await tx.workstation.findFirst({
                                    where: { currentMachineId: assignment.machineId }
                                });
                                workstationId = ws?.id || null;
                            }
                            taskData.push({
                                taskId,
                                productionOrderId: order.id,
                                operationId: opId,
                                departmentId: actualDeptId,
                                machineId: assignment.machineId,
                                workerId: assignment.workerId,
                                workstationId,
                                shiftId: assignment.shiftId || defaultShiftId,
                                targetQuantity: splitQuantity,
                                estimatedTime: splitTime,
                                status: "ASSIGNED",
                                priority: order.priority
                            });
                        }
                    }
                    else {
                        const taskId = generatedTaskIds[idIndex++];
                        taskData.push({
                            taskId,
                            productionOrderId: order.id,
                            operationId: opId,
                            departmentId: actualDeptId,
                            targetQuantity: order.plannedQuantity,
                            estimatedTime,
                            status: "PLANNED",
                            priority: order.priority
                        });
                    }
                }
                if (taskData.length > 0) {
                    await tx.productionTask.createMany({ data: taskData });
                    // Update allocated workstations operationalStatus to RUNNING
                    const allocatedWorkstationIds = taskData
                        .map(t => t.workstationId)
                        .filter((id) => Boolean(id));
                    if (allocatedWorkstationIds.length > 0) {
                        await tx.workstation.updateMany({
                            where: { id: { in: allocatedWorkstationIds } },
                            data: { operationalStatus: "RUNNING" }
                        });
                    }
                }
            }
            // 2.6 Update displayOrder on Operation if operationOrder is provided
            if (data.operationOrder && data.operationOrder.length > 0) {
                for (const opOrder of data.operationOrder) {
                    await tx.operation.update({
                        where: { id: opOrder.operationId },
                        data: { displayOrder: opOrder.stepOrder }
                    });
                }
            }
            // 3. Mark Production Order as IN_PROGRESS (Active on IoT floor)
            if (order.status !== "COMPLETED" && order.status !== "CLOSED") {
                await tx.productionOrder.update({
                    where: { id: order.id },
                    data: { status: "IN_PROGRESS" }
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
        }, { timeout: 30000, isolationLevel: 'Serializable' })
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
            // Dispatch two-way IoT Configuration Commands for each allocated seat & machine
            for (const assignment of result.createdAssignments) {
                try {
                    const machine = await prisma_1.default.machine.findUnique({
                        where: { id: assignment.machineId },
                        include: { terminal: true, room: true }
                    });
                    const worker = await prisma_1.default.worker.findUnique({
                        where: { id: assignment.workerId }
                    });
                    if (machine?.terminal) {
                        const ws = await prisma_1.default.workstation.findFirst({
                            where: { currentMachineId: machine.id }
                        });
                        const seatId = ws?.stationCode || `R${machine.rowIndex || 1}-S${machine.positionIndex || 1}`;
                        await iot_command_service_1.iotCommandService.sendCommand({
                            commandType: "MACHINE_ALLOCATION_UPDATE",
                            deviceId: machine.terminal.terminalCode,
                            machineId: machine.id,
                            seatId,
                            orderId: data.productionOrderId,
                            operationId: assignment.operationId,
                            staffId: worker?.id,
                            nfcId: worker?.nfcCardId || undefined,
                            configurationVersion: 1,
                            payload: {
                                room_id: machine.room?.name || "Room A",
                                row_id: `ROW-${machine.rowIndex || 1}`,
                                seat_id: seatId,
                                machine_code: machine.machineCode,
                                worker_name: worker ? `${worker.firstName} ${worker.lastName}` : null
                            }
                        });
                    }
                }
                catch (cmdErr) {
                    console.warn("Failed to dispatch IoT command for assignment:", cmdErr);
                }
            }
            // Remove it from the final result sent to the client to save bandwidth
            delete result.createdAssignments;
        }
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.MACHINE_UPDATED, {});
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.DASHBOARD_REFRESH, {});
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.DASHBOARD_LIVEFLOOR_UPDATED, {});
        websocket_1.websocketService.publish("workstation.updated", {});
        websocket_1.websocketService.publish("factory.plan.published", { productionOrderId: data.productionOrderId });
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

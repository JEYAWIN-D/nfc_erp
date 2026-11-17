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
    async getAllTasks(filters = {}) {
        const where = {};
        if (filters.productionOrderId)
            where.productionOrderId = Number(filters.productionOrderId);
        if (filters.status)
            where.status = filters.status;
        if (filters.operationId)
            where.operationId = Number(filters.operationId);
        if (filters.machineId)
            where.machineId = Number(filters.machineId);
        if (filters.workerId)
            where.workerId = Number(filters.workerId);
        if (filters.shiftId)
            where.shiftId = Number(filters.shiftId);
        if (filters.departmentId)
            where.departmentId = Number(filters.departmentId);
        if (filters.roomId) {
            where.machine = { roomId: Number(filters.roomId) };
        }
        if (filters.floorId) {
            where.machine = { room: { floorId: Number(filters.floorId) } };
        }
        return prisma_1.default.productionTask.findMany({
            where,
            include: {
                productionOrder: true,
                operation: true,
                department: true,
                shift: true,
                machine: {
                    include: {
                        machineType: true,
                        terminal: true,
                        room: {
                            include: { floor: true }
                        }
                    }
                },
                worker: {
                    include: { department: true, grade: true }
                },
                bundle: true
            },
            orderBy: [{ priority: "desc" }, { createdAt: "desc" }],
        });
    }
    async getTaskById(id) {
        return prisma_1.default.productionTask.findUnique({
            where: { id },
            include: {
                productionOrder: true,
                operation: true,
                department: true,
                shift: true,
                machine: {
                    include: {
                        machineType: true,
                        terminal: true,
                        room: {
                            include: { floor: true }
                        }
                    }
                },
                worker: {
                    include: { department: true, grade: true }
                },
                bundle: true
            },
        });
    }
    async createTask(data) {
        const result = await prisma_1.default.$transaction(async (tx) => {
            const order = await tx.productionOrder.findUnique({
                where: { id: data.productionOrderId }
            });
            if (!order)
                throw new Error("Production order not found");
            const [taskId] = await this.generateUniqueTaskIds(tx, 1);
            const taskStatus = (data.machineId && data.workerId) ? "ASSIGNED" : "PLANNED";
            const createdTask = await tx.productionTask.create({
                data: {
                    ...data,
                    taskId,
                    status: taskStatus,
                },
                include: {
                    productionOrder: true,
                    operation: true,
                    machine: {
                        include: {
                            machineType: true,
                            room: { include: { floor: true } }
                        }
                    },
                    worker: true,
                    shift: true,
                },
            });
            // If both machine and worker are assigned, activate physical assignment
            if (data.machineId && data.workerId) {
                const defaultShift = data.shiftId || (await tx.shift.findFirst({ where: { status: "ACTIVE" } }))?.id || 1;
                await tx.assignment.updateMany({
                    where: {
                        OR: [
                            { machineId: data.machineId, shiftId: defaultShift },
                            { workerId: data.workerId, shiftId: defaultShift }
                        ],
                        status: "ACTIVE"
                    },
                    data: { status: "COMPLETED", releasedAt: new Date() }
                });
                await tx.assignment.create({
                    data: {
                        workerId: data.workerId,
                        machineId: data.machineId,
                        operationId: data.operationId,
                        shiftId: defaultShift,
                        status: "ACTIVE",
                        assignedBy: data.supervisor || "Production Planner",
                        remarks: data.remarks
                    }
                });
            }
            // If order is in PLANNED or DRAFT, update to READY_FOR_PRODUCTION
            if (order.status === "PLANNED" || order.status === "DRAFT") {
                await tx.productionOrder.update({
                    where: { id: order.id },
                    data: { status: client_1.OrderStatus.READY_FOR_PRODUCTION }
                });
            }
            // Log activity
            await tx.activityLog.create({
                data: {
                    category: 'PLANNING',
                    eventType: 'ALLOCATION_CREATED',
                    message: `Allocation ${taskId} (${data.targetQuantity} pcs) created for Order ${order.orderNumber}`,
                    details: {
                        taskId,
                        productionOrderId: order.id,
                        targetQuantity: data.targetQuantity,
                        operationId: data.operationId,
                        machineId: data.machineId,
                        workerId: data.workerId
                    },
                    productionOrderId: order.id
                }
            });
            return createdTask;
        });
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.DASHBOARD_REFRESH, {});
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.MACHINE_UPDATED, {});
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.ASSIGNMENT_CREATED, {});
        websocket_1.websocketService.publish("production-order.updated", { orderId: data.productionOrderId });
        return result;
    }
    async updateTask(id, data) {
        const task = await prisma_1.default.productionTask.findUnique({
            where: { id },
            include: { productionOrder: true }
        });
        if (!task)
            throw new Error("Task not found");
        const previousMachineId = task.machineId;
        const previousWorkerId = task.workerId;
        const previousQuantity = task.targetQuantity;
        const updated = await prisma_1.default.productionTask.update({
            where: { id },
            data,
            include: {
                productionOrder: true,
                operation: true,
                machine: {
                    include: {
                        machineType: true,
                        room: { include: { floor: true } }
                    }
                },
                worker: true,
                shift: true,
            }
        });
        // If machine or worker changed, sync Assignment
        const nextMachineId = data.machineId !== undefined ? data.machineId : task.machineId;
        const nextWorkerId = data.workerId !== undefined ? data.workerId : task.workerId;
        const nextShiftId = data.shiftId !== undefined ? data.shiftId : task.shiftId;
        if (nextMachineId && nextWorkerId && (nextMachineId !== previousMachineId || nextWorkerId !== previousWorkerId)) {
            await prisma_1.default.assignment.updateMany({
                where: {
                    OR: [
                        { machineId: nextMachineId, shiftId: nextShiftId || 1 },
                        { workerId: nextWorkerId, shiftId: nextShiftId || 1 }
                    ],
                    status: "ACTIVE"
                },
                data: { status: "COMPLETED", releasedAt: new Date() }
            });
            await prisma_1.default.assignment.create({
                data: {
                    workerId: nextWorkerId,
                    machineId: nextMachineId,
                    operationId: updated.operationId,
                    shiftId: nextShiftId || 1,
                    status: "ACTIVE",
                    assignedBy: data.supervisor || "Production Planner",
                    remarks: data.remarks || undefined
                }
            });
        }
        // Log update
        await prisma_1.default.activityLog.create({
            data: {
                category: 'PLANNING',
                eventType: 'ALLOCATION_UPDATED',
                message: `Allocation ${task.taskId} updated for Order ${task.productionOrder.orderNumber}`,
                details: {
                    taskId: task.taskId,
                    previous: { machineId: previousMachineId, workerId: previousWorkerId, targetQuantity: previousQuantity },
                    updated: { machineId: nextMachineId, workerId: nextWorkerId, targetQuantity: updated.targetQuantity }
                },
                productionOrderId: task.productionOrderId
            }
        });
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.DASHBOARD_REFRESH, {});
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.MACHINE_UPDATED, {});
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.ASSIGNMENT_UPDATED, {});
        websocket_1.websocketService.publish("production-order.updated", { orderId: task.productionOrderId });
        return updated;
    }
    async deleteTask(id, reason) {
        const task = await prisma_1.default.productionTask.findUnique({
            where: { id },
            include: { productionOrder: true }
        });
        if (!task)
            throw new Error("Task not found");
        // Release any active assignments for this worker/machine
        if (task.workerId || task.machineId) {
            await prisma_1.default.assignment.updateMany({
                where: {
                    OR: [
                        ...(task.workerId ? [{ workerId: task.workerId }] : []),
                        ...(task.machineId ? [{ machineId: task.machineId }] : []),
                    ],
                    status: 'ACTIVE'
                },
                data: {
                    status: 'COMPLETED',
                    releasedAt: new Date(),
                    remarks: reason ? `Released on allocation deletion: ${reason}` : 'Allocation deleted'
                }
            });
        }
        // Set machine to INACTIVE if it has no other running tasks
        if (task.machineId) {
            const otherRunning = await prisma_1.default.productionTask.count({
                where: {
                    machineId: task.machineId,
                    id: { not: id },
                    status: { in: ['RUNNING', 'ASSIGNED'] }
                }
            });
            if (otherRunning === 0) {
                await prisma_1.default.machine.update({
                    where: { id: task.machineId },
                    data: { status: 'INACTIVE' }
                });
            }
        }
        // Log deletion
        await prisma_1.default.activityLog.create({
            data: {
                category: 'PLANNING',
                eventType: 'ALLOCATION_DELETED',
                message: `Allocation ${task.taskId} (${task.targetQuantity} pcs) deleted for Order ${task.productionOrder.orderNumber}${reason ? ` (${reason})` : ''}`,
                details: { taskId: task.taskId, reason, deletedTask: task },
                productionOrderId: task.productionOrderId
            }
        });
        await prisma_1.default.productionTask.delete({
            where: { id }
        });
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.DASHBOARD_REFRESH, {});
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.MACHINE_UPDATED, {});
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.ASSIGNMENT_UPDATED, {});
        websocket_1.websocketService.publish("production-order.updated", { orderId: task.productionOrderId });
        return { success: true, message: `Allocation ${task.taskId} deleted successfully.` };
    }
    async splitTask(id, splitQuantity, targetMachineId, targetWorkerId, targetShiftId, reason) {
        const task = await prisma_1.default.productionTask.findUnique({
            where: { id },
            include: { productionOrder: true }
        });
        if (!task)
            throw new Error("Task not found");
        if (splitQuantity <= 0 || splitQuantity >= task.targetQuantity) {
            throw new Error(`Split quantity must be greater than 0 and less than ${task.targetQuantity}`);
        }
        const remainingQty = task.targetQuantity - splitQuantity;
        const result = await prisma_1.default.$transaction(async (tx) => {
            // 1. Update original task quantity
            const updatedOriginal = await tx.productionTask.update({
                where: { id },
                data: { targetQuantity: remainingQty }
            });
            // 2. Generate new taskId
            const [newTaskId] = await this.generateUniqueTaskIds(tx, 1);
            // 3. Create new task
            const newTask = await tx.productionTask.create({
                data: {
                    taskId: newTaskId,
                    productionOrderId: task.productionOrderId,
                    operationId: task.operationId,
                    departmentId: task.departmentId,
                    machineId: targetMachineId !== undefined ? targetMachineId : task.machineId,
                    workerId: targetWorkerId !== undefined ? targetWorkerId : task.workerId,
                    shiftId: targetShiftId !== undefined ? targetShiftId : task.shiftId,
                    priority: task.priority,
                    estimatedTime: Math.ceil((task.estimatedTime * splitQuantity) / task.targetQuantity),
                    targetQuantity: splitQuantity,
                    status: (targetMachineId && targetWorkerId) ? "ASSIGNED" : "PLANNED",
                    remarks: reason ? `Split from ${task.taskId}: ${reason}` : `Split from ${task.taskId}`
                },
                include: {
                    productionOrder: true,
                    operation: true,
                    machine: { include: { machineType: true, room: { include: { floor: true } } } },
                    worker: true,
                    shift: true
                }
            });
            // 4. Log audit
            await tx.activityLog.create({
                data: {
                    category: 'PLANNING',
                    eventType: 'ALLOCATION_SPLIT',
                    message: `Allocation ${task.taskId} split: ${remainingQty} pcs retained, ${splitQuantity} pcs moved to ${newTaskId}${reason ? ` (${reason})` : ''}`,
                    details: { originalTaskId: task.taskId, newTaskId, remainingQty, splitQuantity, reason },
                    productionOrderId: task.productionOrderId
                }
            });
            return { original: updatedOriginal, split: newTask };
        });
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.DASHBOARD_REFRESH, {});
        websocket_1.websocketService.publish("production-order.updated", { orderId: task.productionOrderId });
        return result;
    }
    async transferTask(id, targetMachineId, targetWorkerId, targetShiftId, reason) {
        if (!reason)
            throw new Error("Reason for transfer is required");
        const task = await prisma_1.default.productionTask.findUnique({
            where: { id },
            include: { productionOrder: true, machine: true, worker: true }
        });
        if (!task)
            throw new Error("Task not found");
        const oldMachineCode = task.machine?.machineCode || 'None';
        const oldWorkerName = task.worker ? `${task.worker.firstName} ${task.worker.lastName}` : 'None';
        const updated = await prisma_1.default.productionTask.update({
            where: { id },
            data: {
                ...(targetMachineId !== undefined && { machineId: targetMachineId }),
                ...(targetWorkerId !== undefined && { workerId: targetWorkerId }),
                ...(targetShiftId !== undefined && { shiftId: targetShiftId }),
                remarks: task.remarks ? `${task.remarks} | Transferred: ${reason}` : `Transferred: ${reason}`
            },
            include: {
                productionOrder: true,
                operation: true,
                machine: { include: { machineType: true, room: { include: { floor: true } } } },
                worker: true,
                shift: true
            }
        });
        // Sync active assignment if new resources specified
        const nextMachine = targetMachineId !== undefined ? targetMachineId : task.machineId;
        const nextWorker = targetWorkerId !== undefined ? targetWorkerId : task.workerId;
        const nextShift = targetShiftId !== undefined ? targetShiftId : task.shiftId;
        if (nextMachine && nextWorker) {
            await prisma_1.default.assignment.updateMany({
                where: {
                    OR: [
                        { machineId: nextMachine, shiftId: nextShift || 1 },
                        { workerId: nextWorker, shiftId: nextShift || 1 }
                    ],
                    status: 'ACTIVE'
                },
                data: { status: 'COMPLETED', releasedAt: new Date() }
            });
            await prisma_1.default.assignment.create({
                data: {
                    workerId: nextWorker,
                    machineId: nextMachine,
                    operationId: task.operationId,
                    shiftId: nextShift || 1,
                    status: 'ACTIVE',
                    assignedBy: 'System Planner',
                    remarks: `Transferred allocation ${task.taskId}: ${reason}`
                }
            });
        }
        const newMachineCode = updated.machine?.machineCode || 'None';
        const newWorkerName = updated.worker ? `${updated.worker.firstName} ${updated.worker.lastName}` : 'None';
        await prisma_1.default.activityLog.create({
            data: {
                category: 'PLANNING',
                eventType: 'ALLOCATION_TRANSFERRED',
                message: `Allocation ${task.taskId} transferred from Machine ${oldMachineCode} / Staff ${oldWorkerName} to Machine ${newMachineCode} / Staff ${newWorkerName}. Reason: ${reason}`,
                details: { taskId: task.taskId, reason, oldMachineCode, newMachineCode, oldWorkerName, newWorkerName },
                productionOrderId: task.productionOrderId
            }
        });
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.DASHBOARD_REFRESH, {});
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.MACHINE_UPDATED, {});
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.ASSIGNMENT_UPDATED, {});
        websocket_1.websocketService.publish("production-order.updated", { orderId: task.productionOrderId });
        return updated;
    }
    async completeTask(id, completedQuantity, remarks) {
        const task = await prisma_1.default.productionTask.findUnique({
            where: { id },
            include: { productionOrder: true }
        });
        if (!task)
            throw new Error("Task not found");
        const finalQty = completedQuantity !== undefined ? completedQuantity : task.targetQuantity;
        const updated = await prisma_1.default.productionTask.update({
            where: { id },
            data: {
                status: 'COMPLETED',
                completedQuantity: finalQty,
                actualEnd: new Date(),
                remarks: remarks ? (task.remarks ? `${task.remarks} | ${remarks}` : remarks) : task.remarks
            },
            include: {
                productionOrder: true,
                operation: true,
                machine: true,
                worker: true
            }
        });
        // Check if all tasks for this order are completed
        const allTasks = await prisma_1.default.productionTask.findMany({
            where: { productionOrderId: task.productionOrderId }
        });
        const allDone = allTasks.every(t => t.status === 'COMPLETED' || t.status === 'CLOSED');
        if (allDone && allTasks.length > 0) {
            await prisma_1.default.productionOrder.update({
                where: { id: task.productionOrderId },
                data: { status: client_1.OrderStatus.COMPLETED }
            });
        }
        await prisma_1.default.activityLog.create({
            data: {
                category: 'PLANNING',
                eventType: 'ALLOCATION_COMPLETED',
                message: `Allocation ${task.taskId} marked as COMPLETED (${finalQty} pcs)${remarks ? ` - ${remarks}` : ''}`,
                details: { taskId: task.taskId, completedQuantity: finalQty, remarks },
                productionOrderId: task.productionOrderId
            }
        });
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.DASHBOARD_REFRESH, {});
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.MACHINE_UPDATED, {});
        websocket_1.websocketService.publish("production-order.updated", { orderId: task.productionOrderId });
        return updated;
    }
    async reopenTask(id, reason) {
        if (!reason)
            throw new Error("Reason for reopening allocation is mandatory");
        const task = await prisma_1.default.productionTask.findUnique({
            where: { id },
            include: { productionOrder: true }
        });
        if (!task)
            throw new Error("Task not found");
        const updated = await prisma_1.default.productionTask.update({
            where: { id },
            data: {
                status: (task.machineId && task.workerId) ? 'ASSIGNED' : 'PLANNED',
                actualEnd: null,
                remarks: task.remarks ? `${task.remarks} | Reopened: ${reason}` : `Reopened: ${reason}`
            },
            include: {
                productionOrder: true,
                operation: true,
                machine: true,
                worker: true
            }
        });
        // If order was COMPLETED, revert back to IN_PROGRESS
        if (task.productionOrder.status === 'COMPLETED' || task.productionOrder.status === 'CLOSED') {
            await prisma_1.default.productionOrder.update({
                where: { id: task.productionOrderId },
                data: { status: client_1.OrderStatus.IN_PROGRESS }
            });
        }
        await prisma_1.default.activityLog.create({
            data: {
                category: 'PLANNING',
                eventType: 'ALLOCATION_REOPENED',
                message: `Allocation ${task.taskId} reopened. Reason: ${reason}`,
                details: { taskId: task.taskId, reason },
                productionOrderId: task.productionOrderId
            }
        });
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.DASHBOARD_REFRESH, {});
        websocket_1.websocketService.publish("production-order.updated", { orderId: task.productionOrderId });
        return updated;
    }
    async getAllocationHistory(productionOrderId) {
        const logs = await prisma_1.default.activityLog.findMany({
            where: {
                ...(productionOrderId ? { productionOrderId } : {}),
                category: { in: ['PLANNING', 'ALLOCATION', 'SYSTEM', 'ATTENDANCE', 'MACHINE'] }
            },
            orderBy: { timestamp: 'desc' },
            take: 100
        });
        return logs;
    }
    async getResourceAvailability() {
        const workers = await resource_availability_service_1.resourceAvailabilityService.getAvailableWorkers();
        const machines = await resource_availability_service_1.resourceAvailabilityService.getAvailableMachines();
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
                                currentMachineId: firstAssignment?.machineId || null,
                                currentWorkerId: firstAssignment?.workerId || null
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
                    const opOrderObj = data.operationOrder?.find(o => o.operationId === opId);
                    const seqOrder = opOrderObj ? opOrderObj.stepOrder : 0;
                    const assignmentsForOp = data.assignments.filter(a => a.operationId === opId);
                    const op = await tx.operation.findUnique({ where: { id: opId } });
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
                        taskData.push({
                            taskId,
                            productionOrderId: order.id,
                            operationId: opId,
                            departmentId: actualDeptId,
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
            // 3. Mark Production Order as READY_FOR_PRODUCTION
            if (order.status !== "COMPLETED" && order.status !== "CLOSED") {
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

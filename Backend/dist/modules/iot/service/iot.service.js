"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.IotService = void 0;
const prisma_1 = __importDefault(require("../../../config/prisma"));
const websocket_1 = require("../../websocket");
class IotService {
    /**
     * Handles a tag scan event from an IoT terminal.
     * If there is an open log, it closes it (Scan Out).
     * If there is no open log, it opens a new one (Scan In).
     */
    async handleScan(tagCode, workerCardId, terminalCode) {
        return prisma_1.default.$transaction(async (tx) => {
            const tag = await tx.bundleTagAssignment.findUnique({
                where: { tagCode }, include: { bundle: { include: { productionOrder: true } } }
            });
            if (!tag || tag.status !== "ASSIGNED" || !tag.bundleId || !tag.bundle) {
                throw new Error("Invalid tag or tag not assigned to an active bundle.");
            }
            const worker = await tx.worker.findUnique({ where: { nfcCardId: workerCardId } });
            if (!worker)
                throw new Error("Worker ID card not recognized.");
            const terminal = await tx.terminal.findUnique({ where: { terminalCode }, include: { machine: true } });
            if (!terminal?.machine)
                throw new Error("Terminal not recognized or not mapped to a machine.");
            const assignment = await tx.assignment.findFirst({
                where: { machineId: terminal.machine.id, workerId: worker.id, status: "ACTIVE" },
                include: { operation: true }
            });
            if (!assignment)
                throw new Error(`Worker not actively assigned to machine ${terminal.machine.machineCode}.`);
            const operation = assignment.operation;
            const openLog = await tx.bundleStageLog.findFirst({
                where: { bundleId: tag.bundle.id, tagId: tag.id, operationId: operation.id, outTime: null }
            });
            // Scan activity confirms terminal is alive and communicating
            if (tx.terminal?.update) {
                await tx.terminal.update({
                    where: { id: terminal.id },
                    data: { lastHeartbeat: new Date() },
                });
            }
            if (openLog) {
                // SCAN OUT
                await tx.bundleStageLog.update({ where: { id: openLog.id }, data: { outTime: new Date() } });
                // is this the last operation in the route?
                const maxOrderTask = await tx.productionTask.findFirst({
                    where: { productionOrderId: tag.bundle.productionOrderId },
                    include: { operation: true },
                    orderBy: { operation: { displayOrder: "desc" } }
                });
                const isFinalOperation = maxOrderTask?.operationId === operation.id;
                const updatedBundle = await tx.bundle.update({
                    where: { id: tag.bundle.id },
                    data: { status: isFinalOperation ? "COMPLETED" : "IN_PROGRESS" }
                });
                const task = await tx.productionTask.findFirst({
                    where: { productionOrderId: tag.bundle.productionOrderId, operationId: operation.id }
                });
                // If it's the final operation, we might mark the task as COMPLETED (or let QC do it).
                // Following the prompt's suggestion: scan-out on final operation -> COMPLETED
                if (isFinalOperation && task && task.status !== "COMPLETED") {
                    await tx.productionTask.update({ where: { id: task.id }, data: { status: "COMPLETED" } });
                }
                const now = new Date();
                websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.BUNDLE_UPDATED, updatedBundle);
                websocket_1.websocketService.broadcast('BUNDLE_UPDATED', updatedBundle);
                websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.FACTORY_TICKER_EVENT, {
                    id: Date.now(),
                    machineId: terminal.machine.id,
                    status: isFinalOperation ? 'idle' : 'running',
                    note: `Bundle ${tag.bundle.bundleNumber} scanned OUT (${operation.operationName})${isFinalOperation ? ' -> QC' : ''}`,
                    changedAt: now.toISOString(),
                    machine: {
                        machineCode: terminal.machine.machineCode,
                        machineName: terminal.machine.machineName,
                    },
                });
                websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.MACHINE_STATUS_CHANGED, {
                    machineId: terminal.machine.id,
                    status: isFinalOperation ? 'idle' : 'running',
                    changedAt: now,
                });
                return { action: "SCAN_OUT", bundle: tag.bundle.bundleNumber, operation: operation.operationName, movedToQC: isFinalOperation };
            }
            else {
                // SCAN IN — enforce sequential stage, ownership, and single-active-bundle rules
                if (tag.bundle.currentOperationId && Number(tag.bundle.currentOperationId) !== Number(operation.id)) {
                    throw new Error(`Sequential Gate: Bundle ${tag.bundle.bundleNumber} is not yet released to ${operation.operationName}.`);
                }
                if (tag.bundle.status === "IN_PROGRESS" &&
                    tag.bundle.currentWorkerId &&
                    Number(tag.bundle.currentWorkerId) !== Number(worker.id)) {
                    throw new Error(`Bundle ${tag.bundle.bundleNumber} is currently In Progress with another operator.`);
                }
                if (tx.bundle?.findFirst) {
                    const activeOtherBundle = await tx.bundle.findFirst({
                        where: {
                            currentWorkerId: worker.id,
                            status: "IN_PROGRESS",
                            id: { not: tag.bundle.id },
                        },
                    });
                    if (activeOtherBundle) {
                        throw new Error(`Operator already has Bundle ${activeOtherBundle.bundleNumber} in progress. Complete it before starting another.`);
                    }
                }
                // SCAN IN
                const newLog = await tx.bundleStageLog.create({
                    data: { bundleId: tag.bundle.id, tagId: tag.id, operationId: operation.id, operatorId: worker.id, inTime: new Date() }
                });
                const task = await tx.productionTask.findFirst({
                    where: { productionOrderId: tag.bundle.productionOrderId, operationId: operation.id }
                });
                if (task && task.status !== "RUNNING") {
                    await tx.productionTask.update({ where: { id: task.id }, data: { status: "RUNNING" } });
                }
                const updatedBundle = await tx.bundle.update({
                    where: { id: tag.bundle.id },
                    data: { currentOperationId: operation.id, currentMachineId: terminal.machine.id, currentWorkerId: worker.id, status: "IN_PROGRESS" }
                });
                const now = new Date();
                websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.BUNDLE_UPDATED, updatedBundle);
                websocket_1.websocketService.broadcast('BUNDLE_UPDATED', updatedBundle);
                websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.FACTORY_TICKER_EVENT, {
                    id: Date.now(),
                    machineId: terminal.machine.id,
                    status: 'running',
                    note: `Bundle ${tag.bundle.bundleNumber} scanned IN for ${operation.operationName}`,
                    changedAt: now.toISOString(),
                    machine: {
                        machineCode: terminal.machine.machineCode,
                        machineName: terminal.machine.machineName,
                    },
                });
                websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.MACHINE_STATUS_CHANGED, {
                    machineId: terminal.machine.id,
                    status: 'running',
                    changedAt: now,
                });
                return { action: "SCAN_IN", bundle: tag.bundle.bundleNumber, operation: operation.operationName };
            }
        });
    }
    async getDemoData(machineId) {
        const numId = Number(machineId);
        const machine = await prisma_1.default.machine.findFirst({
            where: !isNaN(numId) ? { id: numId } : { machineCode: machineId },
            include: {
                assignments: { where: { status: "ACTIVE" }, include: { worker: true, operation: true } },
                terminal: true,
            },
        });
        return machine;
    }
    async simulateDemoScan(machineId) {
        return { success: true, machineId, scannedAt: new Date().toISOString() };
    }
}
exports.IotService = IotService;

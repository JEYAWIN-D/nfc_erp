"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProductionOrderService = void 0;
const production_order_repository_1 = require("../repository/production-order.repository");
const client_1 = require("@prisma/client");
const prisma_1 = __importDefault(require("../../../config/prisma"));
const websocket_1 = require("../../websocket");
class ProductionOrderService {
    repository;
    constructor() {
        this.repository = new production_order_repository_1.ProductionOrderRepository();
    }
    async create(data) {
        const existing = await this.repository.findByOrderNumber(data.orderNumber);
        if (existing) {
            throw new Error(`Production order with order number ${data.orderNumber} already exists`);
        }
        if (new Date(data.plannedStartDate) > new Date(data.plannedEndDate)) {
            throw new Error("Planned start date cannot be after planned end date");
        }
        const created = await this.repository.create({
            ...data,
            plannedStartDate: new Date(data.plannedStartDate),
            plannedEndDate: new Date(data.plannedEndDate),
        });
        websocket_1.websocketService.publish("production-order.created", created);
        websocket_1.websocketService.publish("production-order.updated", { orderId: created.id });
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.DASHBOARD_REFRESH, {});
        return created;
    }
    async findAll() {
        return this.repository.findAll();
    }
    async findById(id) {
        const order = await this.repository.findById(id);
        if (!order) {
            throw new Error("Production order not found");
        }
        return order;
    }
    async update(id, data) {
        const order = await this.findById(id);
        if (data.orderNumber && data.orderNumber !== order.orderNumber) {
            const existing = await this.repository.findByOrderNumber(data.orderNumber);
            if (existing) {
                throw new Error(`Production order with order number ${data.orderNumber} already exists`);
            }
        }
        const startDate = data.plannedStartDate ? new Date(data.plannedStartDate) : order.plannedStartDate;
        const endDate = data.plannedEndDate ? new Date(data.plannedEndDate) : order.plannedEndDate;
        if (startDate > endDate) {
            throw new Error("Planned start date cannot be after planned end date");
        }
        const updateData = { ...data };
        if (data.plannedStartDate)
            updateData.plannedStartDate = new Date(data.plannedStartDate);
        if (data.plannedEndDate)
            updateData.plannedEndDate = new Date(data.plannedEndDate);
        const updated = await this.repository.update(id, updateData);
        websocket_1.websocketService.publish("production-order.updated", { orderId: id });
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.DASHBOARD_REFRESH, {});
        return updated;
    }
    async changeStatus(id, status) {
        const order = await this.findById(id);
        // Block backwards transitions out of terminal states (COMPLETED / CLOSED)
        if (order.status === client_1.OrderStatus.CLOSED) {
            if (status !== order.status) {
                throw new Error(`Cannot transition order from terminal status ${order.status} to ${status}`);
            }
        }
        if (order.status === client_1.OrderStatus.COMPLETED && status !== client_1.OrderStatus.COMPLETED && status !== client_1.OrderStatus.CLOSED) {
            throw new Error(`Cannot transition completed order back to ${status}`);
        }
        // Block starting production without valid planning tasks and bundles
        const isStartingProduction = status === client_1.OrderStatus.RUNNING || status === client_1.OrderStatus.IN_PROGRESS;
        if (isStartingProduction) {
            const hasTasks = Array.isArray(order.productionTasks) && order.productionTasks.length > 0;
            const hasBundles = Array.isArray(order.bundles) && order.bundles.length > 0;
            if (!hasTasks || !hasBundles) {
                throw new Error("Cannot start production: order must have planned tasks and bundles first.");
            }
        }
        const updated = await this.repository.changeStatus(id, status);
        websocket_1.websocketService.publish("production-order.updated", { orderId: id, status });
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.DASHBOARD_REFRESH, {});
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.DASHBOARD_LIVEFLOOR_UPDATED, {});
        return updated;
    }
    /**
     * Delete Production Order:
     * 1. Releases all active worker and machine assignments tied to this order.
     * 2. Sets assigned machines to IDLE (INACTIVE).
     * 3. Sets production order status to CANCELLED for history preservation.
     * 4. Emits real-time WebSocket refresh events across factory floor & boards.
     */
    async delete(id) {
        const order = await this.findById(id);
        // Collect all assigned worker & machine IDs in order tasks
        const workerIds = order.productionTasks
            .map((t) => t.workerId)
            .filter((wId) => Boolean(wId));
        const machineIds = order.productionTasks
            .map((t) => t.machineId)
            .filter((mId) => Boolean(mId));
        // Release active assignments
        if (workerIds.length > 0 || machineIds.length > 0) {
            await prisma_1.default.assignment.updateMany({
                where: {
                    status: 'ACTIVE',
                    OR: [
                        { workerId: { in: workerIds } },
                        { machineId: { in: machineIds } },
                    ],
                },
                data: {
                    status: 'COMPLETED',
                    releasedAt: new Date(),
                },
            });
        }
        // Ensure assigned machines remain ACTIVE and available for future planning
        if (machineIds.length > 0) {
            await prisma_1.default.machine.updateMany({
                where: { id: { in: machineIds } },
                data: { status: 'ACTIVE' },
            });
        }
        // Hard delete order and associated records from database
        const deletedOrder = await this.repository.delete(id);
        // Broadcast WebSocket updates for instant UI synchronization
        websocket_1.websocketService.publish("production-order.deleted", { orderId: id });
        websocket_1.websocketService.publish("production-order.updated", { orderId: id });
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.DASHBOARD_REFRESH, {});
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.MACHINE_UPDATED, {});
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.ATTENDANCE_UPDATED, {});
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.BUNDLE_UPDATED, {});
        return {
            success: true,
            message: `Production Order ${order.orderNumber} permanently deleted.`,
            order: deletedOrder,
        };
    }
}
exports.ProductionOrderService = ProductionOrderService;

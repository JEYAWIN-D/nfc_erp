"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProductionOrderRepository = void 0;
const prisma_1 = __importDefault(require("../../../config/prisma"));
class ProductionOrderRepository {
    async create(data) {
        return prisma_1.default.productionOrder.create({ data });
    }
    async findAll() {
        const orders = await prisma_1.default.productionOrder.findMany({
            orderBy: { createdAt: 'desc' },
            include: {
                bundles: {
                    select: { completedQuantity: true }
                },
                productionTasks: {
                    select: {
                        workerId: true,
                        machineId: true,
                        worker: { select: { firstName: true, lastName: true, employeeCode: true } },
                        machine: { select: { machineName: true, machineCode: true } }
                    }
                },
                _count: {
                    select: { bundles: true }
                }
            }
        });
        return orders.map(order => {
            const bundleCompleted = order.bundles && order.bundles.length > 0
                ? order.bundles.reduce((acc, b) => acc + (b.completedQuantity || 0), 0)
                : order.completedQuantity;
            return {
                ...order,
                completedQuantity: bundleCompleted
            };
        });
    }
    async findById(id) {
        const order = await prisma_1.default.productionOrder.findUnique({
            where: { id },
            include: {
                bundles: true,
                productionTasks: {
                    select: {
                        workerId: true,
                        machineId: true,
                        worker: { select: { firstName: true, lastName: true, employeeCode: true } },
                        machine: { select: { machineName: true, machineCode: true } }
                    }
                },
                _count: {
                    select: { bundles: true }
                }
            }
        });
        if (!order)
            return null;
        const bundleCompleted = order.bundles && order.bundles.length > 0
            ? order.bundles.reduce((acc, b) => acc + (b.completedQuantity || 0), 0)
            : order.completedQuantity;
        return {
            ...order,
            completedQuantity: bundleCompleted
        };
    }
    async findByOrderNumber(orderNumber) {
        return prisma_1.default.productionOrder.findUnique({
            where: { orderNumber }
        });
    }
    async update(id, data) {
        return prisma_1.default.productionOrder.update({
            where: { id },
            data
        });
    }
    async changeStatus(id, status) {
        return prisma_1.default.productionOrder.update({
            where: { id },
            data: { status }
        });
    }
    async delete(id) {
        // 1. Unlink bundle tag assignments so physical RFID/QR tags return to AVAILABLE inventory
        await prisma_1.default.bundleTagAssignment.updateMany({
            where: { bundle: { productionOrderId: id } },
            data: { bundleId: null, status: 'AVAILABLE', releasedAt: new Date() }
        });
        // 2. Cascade delete QC logs for bundles in this order
        await prisma_1.default.qCCheckLog.deleteMany({
            where: { bundle: { productionOrderId: id } }
        });
        // 3. Cascade delete stage logs for bundles in this order
        await prisma_1.default.bundleStageLog.deleteMany({
            where: { bundle: { productionOrderId: id } }
        });
        // 4. Cascade delete production tasks
        await prisma_1.default.productionTask.deleteMany({
            where: { productionOrderId: id }
        });
        // 5. Cascade delete bundles
        await prisma_1.default.bundle.deleteMany({
            where: { productionOrderId: id }
        });
        // 6. Cascade delete ERP sync logs referencing this order
        if (prisma_1.default.erp_sync_logs) {
            await prisma_1.default.erp_sync_logs.deleteMany({
                where: { orderId: id }
            });
        }
        // 7. Cascade delete IoT command logs and event logs for this order
        if (prisma_1.default.iot_command_logs) {
            await prisma_1.default.iot_command_logs.deleteMany({
                where: { order_id: id }
            });
        }
        if (prisma_1.default.iot_event_logs) {
            await prisma_1.default.iot_event_logs.deleteMany({
                where: { orderId: id }
            });
        }
        // 8. Delete the production order itself
        return prisma_1.default.productionOrder.delete({
            where: { id }
        });
    }
}
exports.ProductionOrderRepository = ProductionOrderRepository;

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
        // 1. Find all bundles associated with this production order
        const bundles = await prisma_1.default.bundle.findMany({
            where: { productionOrderId: id },
            select: { id: true },
        });
        const bundleIds = bundles.map((b) => b.id);
        if (bundleIds.length > 0) {
            // 2. Remove rework records for these bundles
            try {
                await prisma_1.default.$executeRawUnsafe('DELETE FROM rework_records WHERE "bundleId" = ANY($1)', bundleIds);
            }
            catch (e) {
                console.warn("Could not delete from rework_records:", e);
            }
            // 3. Delete QC check logs
            await prisma_1.default.qCCheckLog.deleteMany({
                where: { bundleId: { in: bundleIds } },
            });
            // 4. Delete stage logs
            await prisma_1.default.bundleStageLog.deleteMany({
                where: { bundleId: { in: bundleIds } },
            });
            // 5. Release physical RFID tags assigned to these bundles
            await prisma_1.default.bundleTagAssignment.updateMany({
                where: { bundleId: { in: bundleIds } },
                data: {
                    bundleId: null,
                    status: 'AVAILABLE',
                    releasedAt: new Date(),
                },
            });
            // 6. Delete tasks referencing these bundles or order
            await prisma_1.default.productionTask.deleteMany({
                where: {
                    OR: [
                        { productionOrderId: id },
                        { bundleId: { in: bundleIds } },
                    ],
                },
            });
            // 7. Delete bundles
            await prisma_1.default.bundle.deleteMany({
                where: { id: { in: bundleIds } },
            });
        }
        else {
            // If no bundles, just delete production tasks
            await prisma_1.default.productionTask.deleteMany({
                where: { productionOrderId: id },
            });
        }
        // 8. Delete ERP sync logs if any exist
        try {
            await prisma_1.default.$executeRawUnsafe('DELETE FROM erp_sync_logs WHERE "orderId" = $1', id);
        }
        catch (e) {
            console.warn("Could not delete from erp_sync_logs:", e);
        }
        // 9. Delete activity logs referencing this order
        try {
            await prisma_1.default.activityLog.deleteMany({
                where: { productionOrderId: id },
            });
        }
        catch (e) {
            console.warn("Could not delete from activity_logs:", e);
        }
        // 10. Delete the production order
        return prisma_1.default.productionOrder.delete({
            where: { id },
        });
    }
}
exports.ProductionOrderRepository = ProductionOrderRepository;

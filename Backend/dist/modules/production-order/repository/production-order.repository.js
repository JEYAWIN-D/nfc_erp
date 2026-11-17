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
                    include: {
                        worker: { select: { id: true, firstName: true, lastName: true, employeeCode: true, departmentId: true } },
                        machine: {
                            include: {
                                machineType: true,
                                room: {
                                    include: { floor: true }
                                }
                            }
                        },
                        operation: { select: { id: true, operationName: true, operationCode: true, standardMinuteValue: true } },
                        shift: { select: { id: true, shiftName: true, shiftCode: true } },
                        department: { select: { id: true, name: true, code: true } }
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
            const tasks = order.productionTasks || [];
            const totalAllocatedQuantity = tasks.reduce((sum, t) => sum + (t.targetQuantity || 0), 0);
            const pendingAllocationQuantity = Math.max(0, order.plannedQuantity - totalAllocatedQuantity);
            const completedQuantity = bundleCompleted;
            const balanceQuantity = Math.max(0, order.plannedQuantity - completedQuantity);
            const uniqueWorkers = new Set(tasks.map(t => t.workerId).filter(Boolean));
            const uniqueMachines = new Set(tasks.map(t => t.machineId).filter(Boolean));
            const uniqueLocations = new Set(tasks
                .map(t => {
                const m = t.machine;
                if (!m || !m.room)
                    return null;
                return `${m.room.floorId}-${m.roomId}-${m.rowIndex}-${m.positionIndex}`;
            })
                .filter(Boolean));
            let allocationStatus = 'NOT_ALLOCATED';
            if (order.status === 'COMPLETED' || order.status === 'CLOSED') {
                allocationStatus = 'COMPLETED';
            }
            else if (order.status === 'IN_PROGRESS' || order.status === 'RUNNING') {
                allocationStatus = 'IN_PROGRESS';
            }
            else if (completedQuantity >= order.plannedQuantity && order.plannedQuantity > 0) {
                allocationStatus = 'COMPLETED';
            }
            else if (completedQuantity > 0) {
                allocationStatus = 'PARTIALLY_COMPLETED';
            }
            else if (totalAllocatedQuantity >= order.plannedQuantity && order.plannedQuantity > 0) {
                allocationStatus = 'FULLY_ALLOCATED';
            }
            else if (totalAllocatedQuantity > 0) {
                allocationStatus = 'PARTIALLY_ALLOCATED';
            }
            else {
                allocationStatus = 'NOT_ALLOCATED';
            }
            return {
                ...order,
                completedQuantity,
                totalAllocatedQuantity,
                pendingAllocationQuantity,
                balanceQuantity,
                allocatedStaffCount: uniqueWorkers.size,
                allocatedMachinesCount: uniqueMachines.size,
                allocatedLocationsCount: uniqueLocations.size,
                allocationStatus,
            };
        });
    }
    async findById(id) {
        const order = await prisma_1.default.productionOrder.findUnique({
            where: { id },
            include: {
                bundles: true,
                productionTasks: {
                    include: {
                        worker: { select: { id: true, firstName: true, lastName: true, employeeCode: true, departmentId: true } },
                        machine: {
                            include: {
                                machineType: true,
                                room: {
                                    include: { floor: true }
                                }
                            }
                        },
                        operation: { select: { id: true, operationName: true, operationCode: true, standardMinuteValue: true } },
                        shift: { select: { id: true, shiftName: true, shiftCode: true } },
                        department: { select: { id: true, name: true, code: true } }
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
        const tasks = order.productionTasks || [];
        const totalAllocatedQuantity = tasks.reduce((sum, t) => sum + (t.targetQuantity || 0), 0);
        const pendingAllocationQuantity = Math.max(0, order.plannedQuantity - totalAllocatedQuantity);
        const completedQuantity = bundleCompleted;
        const balanceQuantity = Math.max(0, order.plannedQuantity - completedQuantity);
        const uniqueWorkers = new Set(tasks.map(t => t.workerId).filter(Boolean));
        const uniqueMachines = new Set(tasks.map(t => t.machineId).filter(Boolean));
        const uniqueLocations = new Set(tasks
            .map(t => {
            const m = t.machine;
            if (!m || !m.room)
                return null;
            return `${m.room.floorId}-${m.roomId}-${m.rowIndex}-${m.positionIndex}`;
        })
            .filter(Boolean));
        let allocationStatus = 'NOT_ALLOCATED';
        if (order.status === 'COMPLETED' || order.status === 'CLOSED') {
            allocationStatus = 'COMPLETED';
        }
        else if (order.status === 'IN_PROGRESS' || order.status === 'RUNNING') {
            allocationStatus = 'IN_PROGRESS';
        }
        else if (completedQuantity >= order.plannedQuantity && order.plannedQuantity > 0) {
            allocationStatus = 'COMPLETED';
        }
        else if (completedQuantity > 0) {
            allocationStatus = 'PARTIALLY_COMPLETED';
        }
        else if (totalAllocatedQuantity >= order.plannedQuantity && order.plannedQuantity > 0) {
            allocationStatus = 'FULLY_ALLOCATED';
        }
        else if (totalAllocatedQuantity > 0) {
            allocationStatus = 'PARTIALLY_ALLOCATED';
        }
        else {
            allocationStatus = 'NOT_ALLOCATED';
        }
        return {
            ...order,
            completedQuantity,
            totalAllocatedQuantity,
            pendingAllocationQuantity,
            balanceQuantity,
            allocatedStaffCount: uniqueWorkers.size,
            allocatedMachinesCount: uniqueMachines.size,
            allocatedLocationsCount: uniqueLocations.size,
            allocationStatus,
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

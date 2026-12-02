"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.MachineRepository = void 0;
const prisma_1 = __importDefault(require("../../../config/prisma"));
class MachineRepository {
    async create(data) {
        return prisma_1.default.machine.create({
            data,
        });
    }
    async findAll(params) {
        const { machineCode, machineName, departmentId, machineTypeId, status, page = 1, limit = 10, sortBy = "createdAt", sortOrder = "desc" } = params;
        const safePage = Math.max(1, Number(page) || 1);
        const safeLimit = Math.max(1, Math.min(2000, Number(limit) || 10));
        const skip = (safePage - 1) * safeLimit;
        const where = {
            ...(machineCode && { machineCode: { contains: machineCode, mode: "insensitive" } }),
            ...(machineName && { machineName: { contains: machineName, mode: "insensitive" } }),
            ...(departmentId && { departmentId: Number(departmentId) }),
            ...(machineTypeId && { machineTypeId: Number(machineTypeId) }),
            ...(status && { status }),
        };
        // For large limit queries (floor view) use a slim select to avoid huge payloads.
        // Only full includes when limit <= 100 (detail/paginated views).
        const isSlimRequest = Number(limit) > 100;
        // Check if there are any actively running production orders.
        // If there is NO running order, entire app is IDLE (no active machine allocations, tasks, or bundles).
        const runningOrdersCount = await prisma_1.default.productionOrder.count({
            where: { status: { in: ['RUNNING', 'IN_PROGRESS'] } }
        });
        const hasRunningOrder = runningOrdersCount > 0;
        const assignmentFilter = hasRunningOrder ? { status: 'ACTIVE' } : { id: -1 };
        const taskFilter = hasRunningOrder
            ? { status: { in: ['ASSIGNED', 'RUNNING'] }, productionOrder: { status: { in: ['RUNNING', 'IN_PROGRESS'] } } }
            : { id: -1 };
        const bundleFilter = hasRunningOrder
            ? { status: { in: ['IN_PROGRESS', 'CREATED', 'WAITING'] } }
            : { id: -1 };
        const [total, data] = await Promise.all([
            prisma_1.default.machine.count({ where }),
            isSlimRequest
                ? prisma_1.default.machine.findMany({
                    where,
                    skip,
                    take: Number(limit),
                    orderBy: { [sortBy]: sortOrder },
                    select: {
                        id: true,
                        machineCode: true,
                        machineName: true,
                        status: true,
                        roomId: true,
                        rowIndex: true,
                        positionIndex: true,
                        departmentId: true,
                        machineTypeId: true,
                        department: { select: { id: true, name: true } },
                        machineType: { select: { id: true, name: true } },
                        terminal: { select: { id: true, terminalCode: true, status: true, lastHeartbeat: true } },
                        room: { select: { id: true, name: true, floor: { select: { id: true, floorNumber: true } } } },
                        bundles: {
                            where: bundleFilter,
                            take: 1,
                            select: { id: true, bundleNumber: true, quantity: true, completedQuantity: true, status: true }
                        },
                        assignments: {
                            where: assignmentFilter,
                            take: 1,
                            select: {
                                id: true,
                                workerId: true,
                                machineId: true,
                                operationId: true,
                                shiftId: true,
                                assignedAt: true,
                                worker: { select: { id: true, firstName: true, lastName: true, employeeCode: true } },
                                operation: { select: { id: true, operationName: true } },
                                shift: { select: { id: true, shiftName: true } },
                            }
                        },
                        productionTasks: {
                            where: taskFilter,
                            take: 1,
                            select: {
                                id: true, targetQuantity: true, completedQuantity: true, bundleId: true, createdAt: true,
                                operation: { select: { id: true, operationName: true } },
                                worker: { select: { id: true, firstName: true, lastName: true, employeeCode: true } },
                                productionOrder: { select: { id: true, orderNumber: true, styleName: true } },
                                department: { select: { id: true, name: true } },
                            }
                        },
                    }
                })
                : prisma_1.default.machine.findMany({
                    where,
                    skip,
                    take: Number(limit),
                    orderBy: { [sortBy]: sortOrder },
                    include: {
                        department: true,
                        machineType: true,
                        terminal: true,
                        room: true,
                        assignments: {
                            where: assignmentFilter,
                            include: { worker: true, operation: true, shift: true }
                        },
                        bundles: {
                            where: bundleFilter,
                            orderBy: { updatedAt: "desc" },
                            take: 1
                        },
                        productionTasks: {
                            where: taskFilter,
                            include: { productionOrder: true, department: true, operation: true, worker: true },
                            take: 1
                        }
                    }
                })
        ]);
        return {
            total,
            page,
            limit,
            data
        };
    }
    async findById(id) {
        const runningOrdersCount = await prisma_1.default.productionOrder.count({
            where: { status: { in: ['RUNNING', 'IN_PROGRESS'] } }
        });
        const hasRunningOrder = runningOrdersCount > 0;
        const assignmentFilter = hasRunningOrder ? { status: 'ACTIVE' } : { id: -1 };
        const taskFilter = hasRunningOrder
            ? { status: { in: ['ASSIGNED', 'RUNNING'] }, productionOrder: { status: { in: ['RUNNING', 'IN_PROGRESS'] } } }
            : { id: -1 };
        const bundleFilter = hasRunningOrder
            ? { status: { in: ['IN_PROGRESS', 'CREATED', 'WAITING'] } }
            : { id: -1 };
        return prisma_1.default.machine.findUnique({
            where: { id },
            include: {
                department: true,
                machineType: true,
                terminal: true,
                room: true,
                assignments: {
                    where: assignmentFilter,
                    include: { worker: true, operation: true, shift: true }
                },
                bundles: {
                    where: bundleFilter,
                    orderBy: { updatedAt: "desc" },
                    take: 1
                },
                productionTasks: {
                    where: taskFilter,
                    include: {
                        productionOrder: true,
                        department: true,
                        operation: true,
                        worker: true
                    },
                    take: 1
                }
            }
        });
    }
    async findByMachineCode(machineCode) {
        return prisma_1.default.machine.findUnique({
            where: { machineCode },
        });
    }
    async findByTerminal(terminalId) {
        return prisma_1.default.machine.findUnique({
            where: { terminalId },
        });
    }
    async update(id, data) {
        return prisma_1.default.machine.update({
            where: { id },
            data,
        });
    }
    async changeStatus(id, status) {
        return prisma_1.default.machine.update({
            where: { id },
            data: { status },
        });
    }
    async checkDepartmentExists(id) {
        return prisma_1.default.department.findUnique({
            where: { id },
        });
    }
    async checkMachineTypeExists(id) {
        return prisma_1.default.machineType.findUnique({
            where: { id },
        });
    }
    async checkTerminalExists(id) {
        return prisma_1.default.terminal.findUnique({
            where: { id },
        });
    }
    async assignRoom(id, data) {
        return prisma_1.default.machine.update({
            where: { id },
            data,
            include: { room: true },
        });
    }
}
exports.MachineRepository = MachineRepository;

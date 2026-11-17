"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ShiftRepository = void 0;
const prisma_1 = __importDefault(require("../../../config/prisma"));
class ShiftRepository {
    async create(data) {
        return prisma_1.default.shift.create({
            data,
        });
    }
    async findAll(params) {
        const { shiftCode, shiftName, status, page = 1, limit = 10, sortBy = "createdAt", sortOrder = "desc" } = params;
        const skip = (page - 1) * limit;
        const where = {
            ...(shiftCode && { shiftCode: { contains: shiftCode, mode: "insensitive" } }),
            ...(shiftName && { shiftName: { contains: shiftName, mode: "insensitive" } }),
            ...(status && { status }),
        };
        const [total, data] = await Promise.all([
            prisma_1.default.shift.count({ where }),
            prisma_1.default.shift.findMany({
                where,
                skip,
                take: Number(limit),
                orderBy: {
                    [sortBy]: sortOrder,
                },
                include: {
                    _count: {
                        select: {
                            assignments: true,
                            attendances: true,
                            productionTasks: true,
                        },
                    },
                    assignments: {
                        where: { status: "ACTIVE" },
                        include: {
                            worker: true,
                            machine: true,
                            operation: true,
                        },
                    },
                },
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
        const shift = await prisma_1.default.shift.findUnique({
            where: { id },
            include: {
                _count: {
                    select: {
                        assignments: true,
                        attendances: true,
                        productionTasks: true,
                    },
                },
                assignments: {
                    where: { status: "ACTIVE" },
                    include: {
                        worker: {
                            include: {
                                department: true,
                                grade: true
                            }
                        },
                        machine: true,
                        operation: true
                    }
                }
            }
        });
        return shift;
    }
    async findByCode(shiftCode) {
        return prisma_1.default.shift.findUnique({
            where: { shiftCode },
        });
    }
    async findByName(shiftName) {
        return prisma_1.default.shift.findUnique({
            where: { shiftName },
        });
    }
    async update(id, data) {
        return prisma_1.default.shift.update({
            where: { id },
            data,
        });
    }
    async changeStatus(id, status) {
        return prisma_1.default.shift.update({
            where: { id },
            data: { status },
        });
    }
    async createHandover(data) {
        return prisma_1.default.shiftHandover.create({
            data,
            include: {
                shift: true,
                productionOrder: true,
            },
        });
    }
    async findHandovers(where = {}) {
        return prisma_1.default.shiftHandover.findMany({
            where,
            include: {
                shift: true,
                productionOrder: true,
            },
            orderBy: { handoverDate: "desc" },
        });
    }
    async findHandoverById(id) {
        return prisma_1.default.shiftHandover.findUnique({
            where: { id },
            include: {
                shift: true,
                productionOrder: true,
            },
        });
    }
}
exports.ShiftRepository = ShiftRepository;

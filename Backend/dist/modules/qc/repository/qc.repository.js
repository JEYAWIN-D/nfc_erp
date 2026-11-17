"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.QCRepository = void 0;
const prisma_1 = __importDefault(require("../../../config/prisma"));
class QCRepository {
    // ─── QC Staff Allocations ───
    async createAllocation(data) {
        return prisma_1.default.qCStaffAllocation.create({
            data,
            include: {
                qcStaff: true,
                productionOrder: true,
                floor: true,
                room: true,
                shift: true
            }
        });
    }
    async findAllocations(where = {}) {
        return prisma_1.default.qCStaffAllocation.findMany({
            where,
            include: {
                qcStaff: {
                    include: { department: true }
                },
                productionOrder: true,
                floor: true,
                room: true,
                shift: true,
                _count: {
                    select: { sessions: true }
                }
            },
            orderBy: { createdAt: 'desc' }
        });
    }
    async findAllocationById(id) {
        return prisma_1.default.qCStaffAllocation.findUnique({
            where: { id },
            include: {
                qcStaff: { include: { department: true } },
                productionOrder: true,
                floor: true,
                room: true,
                shift: true,
                history: {
                    include: { previousWorker: true, newWorker: true },
                    orderBy: { createdAt: 'desc' }
                }
            }
        });
    }
    async updateAllocation(id, data) {
        return prisma_1.default.qCStaffAllocation.update({
            where: { id },
            data,
            include: {
                qcStaff: true,
                productionOrder: true,
                floor: true,
                room: true,
                shift: true
            }
        });
    }
    async deleteAllocation(id) {
        return prisma_1.default.qCStaffAllocation.delete({
            where: { id }
        });
    }
    async createAllocationHistory(data) {
        return prisma_1.default.qCStaffAllocationHistory.create({
            data,
            include: {
                previousWorker: true,
                newWorker: true
            }
        });
    }
    async findAllocationHistory(productionOrderId) {
        return prisma_1.default.qCStaffAllocationHistory.findMany({
            where: { productionOrderId },
            include: {
                previousWorker: true,
                newWorker: true,
                allocation: true
            },
            orderBy: { createdAt: 'desc' }
        });
    }
    // ─── QC Inspection Sessions (First & Second Tap) ───
    async findActiveSessionByCard(nfcCardId) {
        return prisma_1.default.qCInspectionSession.findFirst({
            where: {
                nfcCardId,
                status: 'ACTIVE'
            },
            include: {
                qcStaff: true,
                productionOrder: true,
                bundle: true,
                machine: true,
                productionWorker: true,
                operation: true,
                floor: true,
                room: true,
                defects: {
                    include: { category: true, responsiblePerson: true }
                }
            },
            orderBy: { firstTapTime: 'desc' }
        });
    }
    async findActiveSessionByWorker(qcStaffId) {
        return prisma_1.default.qCInspectionSession.findFirst({
            where: {
                qcStaffId,
                status: 'ACTIVE'
            },
            include: {
                qcStaff: true,
                productionOrder: true,
                bundle: true,
                machine: true,
                productionWorker: true,
                operation: true,
                floor: true,
                room: true,
                defects: {
                    include: { category: true, responsiblePerson: true }
                }
            },
            orderBy: { firstTapTime: 'desc' }
        });
    }
    async createSession(data) {
        return prisma_1.default.qCInspectionSession.create({
            data,
            include: {
                qcStaff: true,
                productionOrder: true,
                bundle: true,
                machine: true,
                productionWorker: true,
                operation: true,
                floor: true,
                room: true
            }
        });
    }
    async findSessionById(id) {
        return prisma_1.default.qCInspectionSession.findUnique({
            where: { id },
            include: {
                qcStaff: true,
                productionOrder: true,
                bundle: true,
                machine: true,
                productionWorker: true,
                operation: true,
                floor: true,
                room: true,
                defects: {
                    include: { category: true, responsiblePerson: true }
                }
            }
        });
    }
    async updateSession(id, data) {
        return prisma_1.default.qCInspectionSession.update({
            where: { id },
            data,
            include: {
                qcStaff: true,
                productionOrder: true,
                bundle: true,
                machine: true,
                productionWorker: true,
                operation: true,
                defects: {
                    include: { category: true, responsiblePerson: true }
                }
            }
        });
    }
    async findSessions(where = {}, take = 100, skip = 0) {
        return prisma_1.default.qCInspectionSession.findMany({
            where,
            take,
            skip,
            include: {
                qcStaff: true,
                productionOrder: true,
                bundle: true,
                machine: true,
                productionWorker: true,
                operation: true,
                floor: true,
                room: true,
                defects: {
                    include: { category: true }
                }
            },
            orderBy: { firstTapTime: 'desc' }
        });
    }
    // ─── Defect Categories ───
    async findDefectCategories() {
        return prisma_1.default.qCDefectCategory.findMany({
            orderBy: { id: 'asc' }
        });
    }
    async findDefectCategoryById(id) {
        return prisma_1.default.qCDefectCategory.findUnique({ where: { id } });
    }
    async createDefectCategory(data) {
        return prisma_1.default.qCDefectCategory.create({ data });
    }
    async updateDefectCategory(id, data) {
        return prisma_1.default.qCDefectCategory.update({ where: { id }, data });
    }
    // ─── Defect Records ───
    async createDefectRecord(data) {
        return prisma_1.default.qCDefectRecord.create({
            data,
            include: {
                category: true,
                responsiblePerson: true,
                qcInspector: true,
                bundle: true,
                productionOrder: true
            }
        });
    }
    async findDefects(where = {}, take = 200, skip = 0) {
        return prisma_1.default.qCDefectRecord.findMany({
            where,
            take,
            skip,
            include: {
                category: true,
                responsiblePerson: true,
                qcInspector: true,
                productionWorker: true,
                bundle: true,
                machine: true,
                operation: true,
                productionOrder: true,
                session: true
            },
            orderBy: { createdAt: 'desc' }
        });
    }
    async findDefectById(id) {
        return prisma_1.default.qCDefectRecord.findUnique({
            where: { id },
            include: {
                category: true,
                responsiblePerson: true,
                qcInspector: true,
                productionWorker: true,
                bundle: true,
                machine: true,
                operation: true,
                productionOrder: true,
                session: true
            }
        });
    }
    async updateDefect(id, data) {
        return prisma_1.default.qCDefectRecord.update({
            where: { id },
            data,
            include: {
                category: true,
                responsiblePerson: true,
                qcInspector: true,
                bundle: true
            }
        });
    }
    // ─── Inspection Rules ───
    async findInspectionRules(where = {}) {
        return prisma_1.default.qCInspectionRule.findMany({
            where,
            include: { operation: true, productionOrder: true },
            orderBy: { id: 'asc' }
        });
    }
    async createInspectionRule(data) {
        return prisma_1.default.qCInspectionRule.create({ data });
    }
    async updateInspectionRule(id, data) {
        return prisma_1.default.qCInspectionRule.update({ where: { id }, data });
    }
    // ─── Device Mappings ───
    async findDeviceMappings() {
        return prisma_1.default.qCDeviceMapping.findMany({
            include: { terminal: { include: { machine: true } } },
            orderBy: { id: 'asc' }
        });
    }
    async findDeviceMappingByCode(deviceCode) {
        return prisma_1.default.qCDeviceMapping.findUnique({
            where: { deviceCode },
            include: { terminal: { include: { machine: true } } }
        });
    }
}
exports.QCRepository = QCRepository;

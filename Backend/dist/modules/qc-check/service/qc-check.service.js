"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.QCCheckService = void 0;
const qc_check_repository_1 = require("../repository/qc-check.repository");
const prisma_1 = __importDefault(require("../../../config/prisma"));
const websocket_1 = require("../../websocket");
const repo = new qc_check_repository_1.QCCheckRepository();
class QCCheckService {
    async getAll(filters) {
        return repo.findAll(filters);
    }
    async getById(id) {
        const check = await repo.findById(id);
        if (!check)
            throw new Error('QC check not found');
        return check;
    }
    async getByBundle(bundleId) {
        return repo.findByBundle(bundleId);
    }
    async getAccountabilityTrail(bundleId) {
        return repo.getAccountabilityTrail(bundleId);
    }
    async scanTagForQC(tagCode, qcPersonCardId) {
        const qcPerson = await prisma_1.default.worker.findUnique({ where: { nfcCardId: qcPersonCardId } });
        if (!qcPerson)
            throw new Error("QC Inspector ID card not recognized");
        const tag = await prisma_1.default.bundleTagAssignment.findUnique({
            where: { tagCode },
            include: { bundle: { include: { productionOrder: true } } }
        });
        if (!tag || !tag.bundle)
            throw new Error("Invalid Tag or Tag not assigned to an active bundle");
        const trail = await this.getAccountabilityTrail(tag.bundle.id);
        return {
            qcPerson: { id: qcPerson.id, name: `${qcPerson.firstName} ${qcPerson.lastName}` },
            bundle: tag.bundle,
            tag: { id: tag.id, tagCode: tag.tagCode },
            accountabilityTrail: trail
        };
    }
    /**
     * Module 8.1: Create QC Inspection with strict formula enforcement
     * Inspected Quantity = Accepted Quantity + Defective / Reject / Rework Quantity
     */
    async create(dto) {
        const passQty = dto.passQuantity ?? 0;
        const rejectQty = dto.rejectQuantity ?? 0;
        const reworkQty = dto.reworkQuantity ?? 0;
        const sumPieces = passQty + rejectQty + reworkQty;
        if (dto.totalInspectedQuantity !== undefined && dto.totalInspectedQuantity !== sumPieces) {
            throw new Error(`QC Quantity mismatch: Inspected (${dto.totalInspectedQuantity}) must equal Accepted (${passQty}) + Rework (${reworkQty}) + Rejected (${rejectQty}) = ${sumPieces}.`);
        }
        if (sumPieces <= 0) {
            throw new Error("Inspected quantity must be greater than zero.");
        }
        return await prisma_1.default.$transaction(async (tx) => {
            const [bundle, qcPerson] = await Promise.all([
                tx.bundle.findUnique({ where: { id: dto.bundleId } }),
                tx.worker.findUnique({ where: { id: dto.qcPersonId } }),
            ]);
            if (!bundle)
                throw new Error('Bundle not found');
            if (!qcPerson)
                throw new Error('QC person (worker) not found');
            // Idempotency guard for double-counting
            if (dto.qcTier === 'FINAL_QC' && dto.status === 'PASS' && bundle.status === 'QC_COMPLETED') {
                throw new Error('Bundle already QC completed — duplicate scan ignored');
            }
            if (dto.operationId) {
                const op = await tx.operation.findUnique({ where: { id: dto.operationId } });
                if (!op)
                    throw new Error('Operation not found');
            }
            if (dto.workerId) {
                const w = await tx.worker.findUnique({ where: { id: dto.workerId } });
                if (!w)
                    throw new Error('Worker being audited not found');
            }
            // 1. Create QC Check Log
            const check = await tx.qCCheckLog.create({
                data: {
                    bundleId: dto.bundleId,
                    tagId: dto.tagId,
                    qcPersonId: dto.qcPersonId,
                    qcTier: dto.qcTier,
                    operationId: dto.operationId,
                    workerId: dto.workerId,
                    status: dto.status,
                    passQuantity: passQty,
                    rejectQuantity: rejectQty,
                    reworkQuantity: reworkQty,
                    defectNotes: dto.defectNotes,
                },
                include: {
                    bundle: { include: { productionOrder: true } },
                    tag: true,
                    qcPerson: true,
                    operation: true,
                    worker: true,
                }
            });
            // 2. Module 8.2: If rework required, create ReworkRecord and set bundle status to REWORK
            let reworkRecord = null;
            if (reworkQty > 0 || dto.status === 'REWORK') {
                reworkRecord = await tx.reworkRecord.create({
                    data: {
                        qcCheckLogId: check.id,
                        bundleId: dto.bundleId,
                        originalWorkerId: dto.workerId || bundle.currentWorkerId || 1,
                        reworkWorkerId: dto.reworkWorkerId || dto.workerId || bundle.currentWorkerId || null,
                        workstationId: dto.workstationId || null,
                        defectCategory: dto.defectCategory || "GENERAL_DEFECT",
                        defectNotes: dto.defectNotes || "Inline QC detected defects requiring rework",
                        reworkQuantity: reworkQty > 0 ? reworkQty : bundle.quantity,
                        reworkStatus: "PENDING"
                    }
                });
                await tx.bundle.update({
                    where: { id: dto.bundleId },
                    data: { status: 'REWORK' }
                });
                // If workstation is specified, update operational status
                if (dto.workstationId) {
                    await tx.workstation.update({
                        where: { id: dto.workstationId },
                        data: { operationalStatus: 'REWORK' }
                    });
                    websocket_1.websocketService.publish("workstation.updated", {
                        id: dto.workstationId,
                        operationalStatus: 'REWORK'
                    });
                }
                websocket_1.websocketService.publish("rework.created", reworkRecord);
            }
            else if (dto.status === 'FAIL') {
                await tx.bundle.update({
                    where: { id: dto.bundleId },
                    data: { status: 'REWORK' }
                });
            }
            // 3. If final QC passed, mark bundle as QC_COMPLETED and auto-release the tag
            if (dto.qcTier === 'FINAL_QC' && dto.status === 'PASS') {
                await tx.bundle.update({
                    where: { id: dto.bundleId },
                    data: {
                        status: 'QC_COMPLETED',
                        completedQuantity: { increment: passQty }
                    }
                });
                if (dto.tagId) {
                    await tx.bundleTagAssignment.update({
                        where: { id: dto.tagId },
                        data: {
                            bundleId: null,
                            status: 'AVAILABLE',
                            releasedAt: new Date()
                        }
                    });
                }
                // Roll up completed quantity to production order
                const order = await tx.productionOrder.update({
                    where: { id: bundle.productionOrderId },
                    data: { completedQuantity: { increment: passQty } }
                });
                // Complete order if target is reached
                if (order.completedQuantity >= order.plannedQuantity) {
                    await tx.productionOrder.update({
                        where: { id: order.id },
                        data: { status: 'COMPLETED' }
                    });
                }
            }
            websocket_1.websocketService.publish("qc.check.created", check);
            return {
                ...check,
                reworkRecord
            };
        });
    }
    /**
     * Module 8.2: Get Active Rework Queue
     */
    async getReworkQueue(filters) {
        const where = {};
        if (filters?.status)
            where.reworkStatus = filters.status;
        if (filters?.workstationId)
            where.workstationId = filters.workstationId;
        if (filters?.workerId) {
            where.OR = [
                { originalWorkerId: filters.workerId },
                { reworkWorkerId: filters.workerId }
            ];
        }
        return await prisma_1.default.reworkRecord.findMany({
            where,
            include: {
                bundle: {
                    include: {
                        productionOrder: true,
                        currentOperation: true
                    }
                },
                originalWorker: true,
                reworkWorker: true,
                workstation: true,
                qcCheckLog: {
                    include: {
                        qcPerson: true,
                        operation: true
                    }
                }
            },
            orderBy: { assignedAt: 'desc' }
        });
    }
    /**
     * Module 8.2: Start Rework execution
     */
    async startRework(reworkId, workerId) {
        const rework = await prisma_1.default.reworkRecord.findUnique({
            where: { id: reworkId }
        });
        if (!rework)
            throw new Error(`Rework record ${reworkId} not found`);
        const updated = await prisma_1.default.reworkRecord.update({
            where: { id: reworkId },
            data: {
                reworkStatus: 'IN_PROGRESS',
                reworkWorkerId: workerId || rework.reworkWorkerId || rework.originalWorkerId
            },
            include: { bundle: true, workstation: true }
        });
        websocket_1.websocketService.publish("rework.started", updated);
        return updated;
    }
    /**
     * Module 8.2: Complete Rework by operator
     */
    async completeRework(reworkId) {
        const rework = await prisma_1.default.reworkRecord.findUnique({
            where: { id: reworkId }
        });
        if (!rework)
            throw new Error(`Rework record ${reworkId} not found`);
        const updated = await prisma_1.default.reworkRecord.update({
            where: { id: reworkId },
            data: {
                reworkStatus: 'COMPLETED',
                completedAt: new Date()
            },
            include: { bundle: true, workstation: true }
        });
        // Notify QC station that rework bundle is ready for reinspection
        websocket_1.websocketService.publish("rework.completed", updated);
        return updated;
    }
    /**
     * Module 8.2: QC Reinspection and final decision
     */
    async reinspectRework(reworkId, dto) {
        const rework = await prisma_1.default.reworkRecord.findUnique({
            where: { id: reworkId },
            include: { bundle: true }
        });
        if (!rework)
            throw new Error(`Rework record ${reworkId} not found`);
        return await prisma_1.default.$transaction(async (tx) => {
            const isApproved = dto.decision === 'APPROVED';
            const updated = await tx.reworkRecord.update({
                where: { id: reworkId },
                data: {
                    reworkStatus: isApproved ? 'REINSPECTED' : 'REJECTED',
                    reinspectedAt: new Date(),
                    finalDecision: dto.decision,
                    defectNotes: dto.notes ? `${rework.defectNotes || ''} | Reinspect: ${dto.notes}` : rework.defectNotes
                },
                include: { bundle: true, workstation: true }
            });
            // Update bundle status
            await tx.bundle.update({
                where: { id: rework.bundleId },
                data: { status: isApproved ? 'IN_PROGRESS' : 'HOLD' }
            });
            // If workstation was attached, restore operational status
            if (rework.workstationId) {
                await tx.workstation.update({
                    where: { id: rework.workstationId },
                    data: { operationalStatus: 'AVAILABLE' }
                });
                websocket_1.websocketService.publish("workstation.updated", {
                    id: rework.workstationId,
                    operationalStatus: 'AVAILABLE'
                });
            }
            websocket_1.websocketService.publish("rework.reinspected", updated);
            return updated;
        });
    }
}
exports.QCCheckService = QCCheckService;

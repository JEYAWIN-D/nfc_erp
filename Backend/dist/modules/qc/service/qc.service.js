"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.QCService = void 0;
const qc_repository_1 = require("../repository/qc.repository");
const qc_staff_repository_1 = require("../../qc-staff/repository/qc-staff.repository");
const prisma_1 = __importDefault(require("../../../config/prisma"));
const websocket_1 = require("../../websocket");
class QCService {
    repo = new qc_repository_1.QCRepository();
    qcStaffRepo = new qc_staff_repository_1.QCStaffRepository();
    async assertQCStaffPresent(qcStaffId) {
        const staff = await prisma_1.default.qCStaff.findUnique({ where: { id: qcStaffId } });
        if (!staff || staff.status !== 'ACTIVE') {
            throw new Error(`QC staff member (ID: ${qcStaffId}) not found or inactive`);
        }
        const [enriched] = await this.qcStaffRepo.enrichWithWorkerAttendance([staff]);
        const attStatus = String(enriched?.attendanceStatus || 'PRESENT').toUpperCase();
        if (attStatus !== 'PRESENT' || enriched?.isEligibleProduction === false) {
            throw new Error(`Cannot assign ${staff.name} (${staff.staffId}): QC Inspector is currently ${attStatus.replace('_', ' ')} and not PRESENT.`);
        }
        return enriched;
    }
    // ═══════════════════════════════════════════════════════════════════════
    // 1. QC STAFF ALLOCATION (PLANNING MODULE INTEGRATION)
    // ═══════════════════════════════════════════════════════════════════════
    async allocateStaff(dto) {
        await this.assertQCStaffPresent(dto.qcStaffId);
        const order = await prisma_1.default.productionOrder.findUnique({
            where: { id: dto.productionOrderId }
        });
        if (!order) {
            throw new Error(`Production order (ID: ${dto.productionOrderId}) not found`);
        }
        const allocation = await this.repo.createAllocation({
            productionOrderId: dto.productionOrderId,
            qcStaffId: dto.qcStaffId,
            shiftId: dto.shiftId || null,
            startDate: dto.startDate ? new Date(dto.startDate) : new Date(),
            endDate: dto.endDate ? new Date(dto.endDate) : null,
            status: dto.status || 'ACTIVE',
            unitName: dto.unitName || 'Unit 1',
            floorId: dto.floorId || null,
            roomId: dto.roomId || null,
            machineArea: dto.machineArea || null,
            positions: dto.positions || [],
            responsibilities: dto.responsibilities || ['INLINE_QC'],
            remarks: dto.remarks || null
        });
        // Record initial audit history
        await this.repo.createAllocationHistory({
            allocationId: allocation.id,
            productionOrderId: dto.productionOrderId,
            newStaffId: dto.qcStaffId,
            newLocation: {
                unitName: allocation.unitName,
                floorId: allocation.floorId,
                roomId: allocation.roomId,
                machineArea: allocation.machineArea,
                positions: allocation.positions
            },
            changeType: 'CREATED',
            reason: 'Initial QC staff project allocation'
        });
        websocket_1.websocketService.publish('qc.allocation.created', allocation);
        websocket_1.websocketService.publish('production-order.updated', { orderId: dto.productionOrderId });
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.DASHBOARD_REFRESH, {});
        return allocation;
    }
    async getAllocations(filters = {}) {
        const where = {};
        if (filters.productionOrderId) {
            where.productionOrderId = Number(filters.productionOrderId);
        }
        if (filters.status) {
            where.status = filters.status;
        }
        if (filters.qcStaffId) {
            where.qcStaffId = Number(filters.qcStaffId);
        }
        if (filters.roomId) {
            where.roomId = Number(filters.roomId);
        }
        if (filters.floorId) {
            where.floorId = Number(filters.floorId);
        }
        const allocations = await this.repo.findAllocations(where);
        const staffToEnrich = allocations.map((a) => a.qcStaff).filter(Boolean);
        const enrichedList = await this.qcStaffRepo.enrichWithWorkerAttendance(staffToEnrich);
        const enrichedMap = new Map(enrichedList.map((s) => [s.id, s]));
        return allocations.map((a) => {
            if (a.qcStaff && enrichedMap.has(a.qcStaff.id)) {
                const enriched = enrichedMap.get(a.qcStaff.id);
                Object.assign(a.qcStaff, {
                    attendanceStatus: enriched.attendanceStatus,
                    isEligibleProduction: enriched.isEligibleProduction,
                });
            }
            return a;
        });
    }
    async getAllocationById(id) {
        const allocation = await this.repo.findAllocationById(id);
        if (!allocation)
            throw new Error('QC Staff allocation not found');
        return allocation;
    }
    async updateAllocation(id, dto) {
        const existing = await this.repo.findAllocationById(id);
        if (!existing)
            throw new Error('QC Staff allocation not found');
        const updated = await this.repo.updateAllocation(id, {
            shiftId: dto.shiftId !== undefined ? dto.shiftId : existing.shiftId,
            startDate: dto.startDate ? new Date(dto.startDate) : existing.startDate,
            endDate: dto.endDate ? new Date(dto.endDate) : existing.endDate,
            status: dto.status || existing.status,
            unitName: dto.unitName !== undefined ? dto.unitName : existing.unitName,
            floorId: dto.floorId !== undefined ? dto.floorId : existing.floorId,
            roomId: dto.roomId !== undefined ? dto.roomId : existing.roomId,
            machineArea: dto.machineArea !== undefined ? dto.machineArea : existing.machineArea,
            positions: dto.positions !== undefined ? dto.positions : existing.positions,
            responsibilities: dto.responsibilities !== undefined ? dto.responsibilities : existing.responsibilities,
            remarks: dto.remarks !== undefined ? dto.remarks : existing.remarks
        });
        await this.repo.createAllocationHistory({
            allocationId: id,
            productionOrderId: existing.productionOrderId,
            previousStaffId: existing.qcStaffId,
            newStaffId: existing.qcStaffId,
            changeType: 'EDITED',
            reason: 'QC Staff allocation details modified'
        });
        websocket_1.websocketService.publish('qc.allocation.updated', updated);
        return updated;
    }
    async swapStaff(dto) {
        const existing = await this.repo.findAllocationById(dto.allocationId);
        if (!existing)
            throw new Error('QC Staff allocation not found');
        await this.assertQCStaffPresent(dto.newWorkerId);
        const previousStaffId = existing.qcStaffId;
        // Update allocation to new staff
        const updated = await this.repo.updateAllocation(dto.allocationId, {
            qcStaffId: dto.newWorkerId
        });
        // Audit log - records both previous and replacement staff with reasons
        await this.repo.createAllocationHistory({
            allocationId: dto.allocationId,
            productionOrderId: existing.productionOrderId,
            previousStaffId,
            newStaffId: dto.newWorkerId,
            previousLocation: {
                unitName: existing.unitName,
                floorId: existing.floorId,
                roomId: existing.roomId,
                machineArea: existing.machineArea,
                positions: existing.positions
            },
            newLocation: {
                unitName: existing.unitName,
                floorId: existing.floorId,
                roomId: existing.roomId,
                machineArea: existing.machineArea,
                positions: existing.positions
            },
            changeType: 'SWAPPED',
            reason: dto.reason,
            approvedBy: dto.approvedBy || 'Planning Manager'
        });
        websocket_1.websocketService.publish('qc.allocation.swapped', {
            allocationId: dto.allocationId,
            previousStaffId,
            newStaffId: dto.newWorkerId
        });
        websocket_1.websocketService.publish('production-order.updated', { orderId: existing.productionOrderId });
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.DASHBOARD_REFRESH, {});
        return updated;
    }
    async transferLocation(dto) {
        const existing = await this.repo.findAllocationById(dto.allocationId);
        if (!existing)
            throw new Error('QC Staff allocation not found');
        const previousLocation = {
            unitName: existing.unitName,
            floorId: existing.floorId,
            roomId: existing.roomId,
            machineArea: existing.machineArea,
            positions: existing.positions
        };
        const newLocation = {
            unitName: dto.unitName !== undefined ? dto.unitName : existing.unitName,
            floorId: dto.floorId !== undefined ? dto.floorId : existing.floorId,
            roomId: dto.roomId !== undefined ? dto.roomId : existing.roomId,
            machineArea: dto.machineArea !== undefined ? dto.machineArea : existing.machineArea,
            positions: dto.positions !== undefined ? dto.positions : existing.positions
        };
        const updated = await this.repo.updateAllocation(dto.allocationId, {
            unitName: newLocation.unitName,
            floorId: newLocation.floorId,
            roomId: newLocation.roomId,
            machineArea: newLocation.machineArea,
            positions: newLocation.positions
        });
        await this.repo.createAllocationHistory({
            allocationId: dto.allocationId,
            productionOrderId: existing.productionOrderId,
            previousStaffId: existing.qcStaffId,
            newStaffId: existing.qcStaffId,
            previousLocation,
            newLocation,
            changeType: 'TRANSFERRED',
            reason: dto.reason,
            approvedBy: dto.approvedBy || 'Floor Supervisor'
        });
        websocket_1.websocketService.publish('qc.allocation.transferred', updated);
        return updated;
    }
    async deleteAllocation(id, reason = 'Assignment completed or removed') {
        const existing = await this.repo.findAllocationById(id);
        if (!existing)
            throw new Error('QC Staff allocation not found');
        // Create history before deletion
        await this.repo.createAllocationHistory({
            allocationId: id,
            productionOrderId: existing.productionOrderId,
            previousStaffId: existing.qcStaffId,
            changeType: 'DEACTIVATED',
            reason: reason
        });
        // Soft deactivation by default to maintain referential integrity
        const deactivated = await this.repo.updateAllocation(id, { status: 'INACTIVE' });
        websocket_1.websocketService.publish('qc.allocation.deactivated', { id });
        return deactivated;
    }
    async getAllocationHistory(productionOrderId) {
        return this.repo.findAllocationHistory(productionOrderId);
    }
    // ═══════════════════════════════════════════════════════════════════════
    // 2. RFID / IoT FIRST TAP & SECOND TAP WORKFLOW ENGINE
    // ═══════════════════════════════════════════════════════════════════════
    async handleQCTap(dto) {
        // 1. Identify QC Inspector by NFC Card ID
        const inspector = await prisma_1.default.qCStaff.findUnique({
            where: { nfcCardId: dto.nfcCardId },
            include: { assignedShift: true, floor: true }
        });
        if (!inspector || inspector.status !== 'ACTIVE') {
            throw new Error(`QC Inspector RFID Card "${dto.nfcCardId}" is not recognized or is inactive.`);
        }
        // 2. Check for an active session for this inspector
        const activeSession = await this.repo.findActiveSessionByCard(dto.nfcCardId);
        if (activeSession) {
            // ─────────────────────────────────────────────────────────────────
            // SECOND TAP — END / CLOSE QC INSPECTION SESSION
            // ─────────────────────────────────────────────────────────────────
            const now = new Date();
            const elapsedSeconds = (now.getTime() - new Date(activeSession.firstTapTime).getTime()) / 1000;
            // Debounce protection: ignore duplicate tap within 3 seconds
            if (elapsedSeconds < 3) {
                return {
                    action: 'DUPLICATE_TAP_IGNORED',
                    session: activeSession,
                    message: 'Duplicate RFID tap detected within 3 seconds — session remains active.'
                };
            }
            const durationMinutes = Math.max(0.1, Number((elapsedSeconds / 60).toFixed(2)));
            const completedSession = await this.repo.updateSession(activeSession.id, {
                secondTapTime: now,
                durationMinutes,
                status: 'COMPLETED'
            });
            websocket_1.websocketService.publish('qc.session.completed', completedSession);
            return {
                action: 'SECOND_TAP_END',
                session: completedSession,
                inspector: {
                    id: inspector.id,
                    name: inspector.name,
                    employeeCode: inspector.staffId
                },
                message: `QC Inspection Session ${completedSession.sessionNumber} closed (${durationMinutes} min).`
            };
        }
        // ─────────────────────────────────────────────────────────────────
        // FIRST TAP — START QC INSPECTION SESSION
        // ─────────────────────────────────────────────────────────────────
        // Check project allocation for this QC staff
        const allocation = await prisma_1.default.qCStaffAllocation.findFirst({
            where: {
                qcStaffId: inspector.id,
                status: 'ACTIVE'
            },
            include: {
                productionOrder: true,
                room: true,
                floor: true
            },
            orderBy: { createdAt: 'desc' }
        });
        // Resolve location hierarchy: check locationHint -> allocation -> reader mapping -> default
        let unitName = dto.locationHint?.unitName || allocation?.unitName || 'Unit 1';
        let floorId = dto.locationHint?.floorId || allocation?.floorId || null;
        let roomId = dto.locationHint?.roomId || allocation?.roomId || null;
        let machineArea = dto.locationHint?.machineArea || allocation?.machineArea || 'Machine Area A';
        let position = dto.locationHint?.position || (Array.isArray(allocation?.positions) && allocation.positions.length > 0 ? allocation.positions[0] : 'A1');
        // If reader ID provided, check device mapping
        if (dto.readerId) {
            const deviceMapping = await this.repo.findDeviceMappingByCode(dto.readerId);
            if (deviceMapping) {
                unitName = deviceMapping.unitName || unitName;
                floorId = deviceMapping.floorId || floorId;
                roomId = deviceMapping.roomId || roomId;
                machineArea = deviceMapping.machineArea || machineArea;
                position = deviceMapping.position || position;
            }
        }
        // Determine target production order
        let targetOrderId = allocation?.productionOrderId;
        if (!targetOrderId) {
            // Look up any running order on floor/room
            const runningOrder = await prisma_1.default.productionOrder.findFirst({
                where: { status: { in: ['RUNNING', 'IN_PROGRESS', 'READY_FOR_PRODUCTION'] } },
                orderBy: { updatedAt: 'desc' }
            });
            targetOrderId = runningOrder?.id;
        }
        const productionOrder = targetOrderId
            ? await prisma_1.default.productionOrder.findUnique({ where: { id: targetOrderId } })
            : null;
        // Auto-detect production machine at this location
        let machine = null;
        if (roomId) {
            machine = await prisma_1.default.machine.findFirst({
                where: { roomId: roomId, status: 'ACTIVE' },
                include: { machineType: true }
            });
        }
        if (!machine) {
            machine = await prisma_1.default.machine.findFirst({
                where: { status: 'ACTIVE' },
                include: { machineType: true }
            });
        }
        // Auto-detect active operator working at this machine / position
        let productionWorker = null;
        if (machine) {
            const activeAssignment = await prisma_1.default.assignment.findFirst({
                where: { machineId: machine.id, status: 'ACTIVE' },
                include: { worker: true, operation: true }
            });
            if (activeAssignment?.worker) {
                productionWorker = activeAssignment.worker;
            }
        }
        // Auto-detect active bundle for this production order & operation
        let activeBundle = null;
        if (targetOrderId) {
            activeBundle = await prisma_1.default.bundle.findFirst({
                where: {
                    productionOrderId: targetOrderId,
                    status: 'IN_PROGRESS'
                },
                include: { currentOperation: true }
            });
            if (!activeBundle) {
                activeBundle = await prisma_1.default.bundle.findFirst({
                    where: {
                        productionOrderId: targetOrderId,
                        status: 'CREATED'
                    },
                    include: { currentOperation: true }
                });
            }
        }
        // Resolve active operation
        let operationId = null;
        if (activeBundle?.currentOperationId) {
            operationId = activeBundle.currentOperationId;
        }
        else if (machine) {
            const opAssign = await prisma_1.default.machineOperationAssignment.findFirst({
                where: { machineId: machine.id, status: 'ACTIVE' }
            });
            if (opAssign)
                operationId = opAssign.operationId;
        }
        const sessionNumber = `QC-SESS-${Date.now().toString().slice(-6)}`;
        // Create active inspection session
        const session = await this.repo.createSession({
            sessionNumber,
            qcStaffId: inspector.id,
            nfcCardId: dto.nfcCardId,
            readerId: dto.readerId || null,
            allocationId: allocation?.id || null,
            productionOrderId: targetOrderId || null,
            bundleId: activeBundle?.id || null,
            machineId: machine?.id || null,
            productionWorkerId: productionWorker?.id || null,
            operationId: operationId,
            unitName,
            floorId,
            roomId,
            machineArea,
            position,
            inspectionType: allocation?.responsibilities?.[0] || 'INLINE_QC',
            status: 'ACTIVE',
            firstTapTime: new Date()
        });
        websocket_1.websocketService.publish('qc.session.started', session);
        return {
            action: 'FIRST_TAP_START',
            session,
            inspector: {
                id: inspector.id,
                name: inspector.name,
                employeeCode: inspector.staffId,
                nfcCardId: inspector.nfcCardId,
                department: inspector.designation || 'Quality Assurance'
            },
            productionDetails: {
                orderNumber: productionOrder?.orderNumber || 'PO-DEFAULT',
                buyerName: productionOrder?.buyerName || 'Buyer',
                styleName: productionOrder?.styleName || 'Shirt',
                styleNumber: productionOrder?.styleNumber || 'STY-001',
                plannedQuantity: productionOrder?.plannedQuantity || 1000
            },
            locationDetails: {
                unitName,
                floorId,
                roomId,
                machineArea,
                position
            },
            machineDetails: machine ? {
                id: machine.id,
                machineCode: machine.machineCode,
                machineName: machine.machineName,
                machineType: machine.machineType?.name
            } : null,
            productionWorkerDetails: productionWorker ? {
                id: productionWorker.id,
                name: `${productionWorker.firstName} ${productionWorker.lastName}`,
                employeeCode: productionWorker.employeeCode
            } : null,
            bundleDetails: activeBundle ? {
                id: activeBundle.id,
                bundleNumber: activeBundle.bundleNumber,
                quantity: activeBundle.quantity,
                completedQuantity: activeBundle.completedQuantity,
                status: activeBundle.status,
                operationName: activeBundle.currentOperation?.operationName || 'Sewing'
            } : null,
            message: `QC Session ${sessionNumber} started for ${inspector.name} at ${position}`
        };
    }
    // ═══════════════════════════════════════════════════════════════════════
    // 3. QC INSPECTION RESULTS & DEFECT SUBMISSION
    // ═══════════════════════════════════════════════════════════════════════
    async submitInspectionResults(sessionId, dto) {
        const session = await this.repo.findSessionById(sessionId);
        if (!session) {
            const err = new Error('QC Inspection session not found');
            err.status = 404;
            throw err;
        }
        // Prevent overwriting already finalized/closed QC records
        if (session.status === 'SUPERVISOR_CLOSED' ||
            (session.status === 'COMPLETED' && Boolean(session.overallResult) && (session.totalChecked || 0) > 0)) {
            const err = new Error('QC inspection record is already finalized and cannot be overwritten.');
            err.status = 409;
            throw err;
        }
        // Enforce Total Inspected = Verified/Pass + Defective + Rework + Rejected
        const totalChecked = Number(dto.totalChecked) || 0;
        const verifiedQty = Number(dto.verifiedQty) || 0;
        const defectiveQty = Number(dto.defectiveQty) || 0;
        const reworkQty = Number(dto.reworkQty) || 0;
        const rejectedQty = Number(dto.rejectedQty) || 0;
        if (verifiedQty < 0 || defectiveQty < 0 || reworkQty < 0 || rejectedQty < 0 || totalChecked < 0) {
            const err = new Error('QC quantities cannot be negative.');
            err.status = 400;
            throw err;
        }
        const tallySum = verifiedQty + defectiveQty + reworkQty + rejectedQty;
        if (totalChecked > 0 && tallySum !== totalChecked) {
            const err = new Error(`Invalid QC quantity combination: Verified (${verifiedQty}) + Defective (${defectiveQty}) + Rework (${reworkQty}) + Rejected (${rejectedQty}) = ${tallySum}, expected Total Inspected (${totalChecked}).`);
            err.status = 400;
            throw err;
        }
        // Create defect records if any were recorded
        const createdDefects = [];
        if (dto.defects && dto.defects.length > 0) {
            if (!session.productionOrderId || !session.bundleId) {
                const err = new Error('Cannot log defects: QC session is not linked to a valid production order and bundle.');
                err.status = 400;
                throw err;
            }
            let defectIdx = 1;
            for (const d of dto.defects) {
                const defectCode = `DEF-${Date.now().toString().slice(-6)}-${defectIdx++}`;
                const record = await this.repo.createDefectRecord({
                    defectCode,
                    sessionId: session.id,
                    productionOrderId: session.productionOrderId,
                    bundleId: session.bundleId,
                    machineId: session.machineId || null,
                    productionWorkerId: session.productionWorkerId || null,
                    qcInspectorId: session.qcStaffId,
                    operationId: session.operationId || null,
                    categoryId: d.categoryId || null,
                    categoryName: d.categoryName,
                    severity: d.severity,
                    defectQty: d.defectQty || 1,
                    garmentLocation: d.garmentLocation || null,
                    description: d.description || null,
                    status: 'OPEN',
                    responsiblePersonId: d.responsiblePersonId || session.productionWorkerId || null
                });
                createdDefects.push(record);
            }
        }
        // Update session with verified quantities and overall result
        const updatedSession = await this.repo.updateSession(sessionId, {
            totalChecked: dto.totalChecked,
            verifiedQty: dto.verifiedQty,
            defectiveQty: dto.defectiveQty,
            reworkQty: dto.reworkQty,
            rejectedQty: dto.rejectedQty,
            overallResult: dto.overallResult,
            remarks: dto.remarks || session.remarks,
            inspectionType: dto.inspectionType || session.inspectionType
        });
        // If rework or fail, emit notification
        if (dto.overallResult === 'FAIL' || dto.overallResult === 'REWORK') {
            websocket_1.websocketService.publish('qc.defect.detected', {
                sessionId,
                defects: createdDefects,
                bundleId: session.bundleId
            });
        }
        websocket_1.websocketService.publish('qc.session.updated', updatedSession);
        return {
            session: updatedSession,
            defects: createdDefects,
            message: 'QC inspection results and defects successfully logged.'
        };
    }
    async supervisorCloseSession(sessionId, dto) {
        const session = await this.repo.findSessionById(sessionId);
        if (!session)
            throw new Error('QC Inspection session not found');
        const now = new Date();
        const durationMinutes = Math.max(0.1, Number(((now.getTime() - new Date(session.firstTapTime).getTime()) / 60000).toFixed(2)));
        const updated = await this.repo.updateSession(sessionId, {
            status: 'SUPERVISOR_CLOSED',
            secondTapTime: now,
            durationMinutes,
            closedBySupervisor: true,
            closureReason: dto.reason,
            overallResult: dto.forcedResult || session.overallResult || 'PASS',
            remarks: dto.remarks ? `${session.remarks ? session.remarks + ' | ' : ''}Supervisor Note: ${dto.remarks}` : session.remarks
        });
        websocket_1.websocketService.publish('qc.session.supervisor_closed', updated);
        return updated;
    }
    // ═══════════════════════════════════════════════════════════════════════
    // 4. DEFECT MANAGEMENT & CORRECTIVE ACTION
    // ═══════════════════════════════════════════════════════════════════════
    async getDefects(filters = {}) {
        const where = {};
        if (filters.productionOrderId)
            where.productionOrderId = Number(filters.productionOrderId);
        if (filters.bundleId)
            where.bundleId = Number(filters.bundleId);
        if (filters.status)
            where.status = filters.status;
        if (filters.severity)
            where.severity = filters.severity;
        if (filters.responsiblePersonId)
            where.responsiblePersonId = Number(filters.responsiblePersonId);
        if (filters.qcInspectorId)
            where.qcInspectorId = Number(filters.qcInspectorId);
        return this.repo.findDefects(where);
    }
    async updateDefectStatus(defectId, dto) {
        const existing = await this.repo.findDefectById(defectId);
        if (!existing)
            throw new Error('Defect record not found');
        const dataToUpdate = { status: dto.status };
        if (dto.correctiveAction !== undefined)
            dataToUpdate.correctiveAction = dto.correctiveAction;
        if (dto.reworkNotes !== undefined)
            dataToUpdate.reworkNotes = dto.reworkNotes;
        if (dto.reinspectionResult !== undefined)
            dataToUpdate.reinspectionResult = dto.reinspectionResult;
        if (dto.responsiblePersonId !== undefined)
            dataToUpdate.responsiblePersonId = dto.responsiblePersonId;
        if (dto.status === 'RESOLVED' || dto.status === 'CLOSED') {
            dataToUpdate.closureDate = new Date();
        }
        const updated = await this.repo.updateDefect(defectId, dataToUpdate);
        websocket_1.websocketService.publish('qc.defect.updated', updated);
        return updated;
    }
    async getDefectCategories() {
        return this.repo.findDefectCategories();
    }
    async createDefectCategory(data) {
        return this.repo.createDefectCategory(data);
    }
    async updateDefectCategory(id, data) {
        return this.repo.updateDefectCategory(id, data);
    }
    // ═══════════════════════════════════════════════════════════════════════
    // 5. QC DASHBOARD & COMPREHENSIVE REPORTS
    // ═══════════════════════════════════════════════════════════════════════
    async getQCDashboard(filters = {}) {
        const [activeProjectsCount, totalQCInspectors, activeSessions, allSessions, defects, allocations] = await Promise.all([
            prisma_1.default.productionOrder.count({ where: { status: { in: ['RUNNING', 'IN_PROGRESS', 'READY_FOR_PRODUCTION'] } } }),
            prisma_1.default.qCStaff.count({ where: { status: 'ACTIVE' } }),
            this.repo.findSessions({ status: 'ACTIVE' }),
            this.repo.findSessions({}, 500),
            this.repo.findDefects({}, 500),
            this.repo.findAllocations({ status: 'ACTIVE' })
        ]);
        const totalInspections = allSessions.length;
        const totalPiecesChecked = allSessions.reduce((acc, s) => acc + s.totalChecked, 0);
        const totalVerifiedPieces = allSessions.reduce((acc, s) => acc + s.verifiedQty, 0);
        const totalDefectivePieces = allSessions.reduce((acc, s) => acc + s.defectiveQty, 0);
        const totalReworkPieces = allSessions.reduce((acc, s) => acc + s.reworkQty, 0);
        const totalRejectedPieces = allSessions.reduce((acc, s) => acc + s.rejectedQty, 0);
        const openDefects = defects.filter(d => d.status === 'OPEN' || d.status === 'ASSIGNED' || d.status === 'UNDER_CORRECTION').length;
        const resolvedDefects = defects.filter(d => d.status === 'RESOLVED' || d.status === 'CLOSED').length;
        const passCount = allSessions.filter(s => s.overallResult === 'PASS').length;
        const passPercentage = totalInspections > 0 ? Number(((passCount / totalInspections) * 100).toFixed(1)) : 100;
        const failurePercentage = totalInspections > 0 ? Number((((totalInspections - passCount) / totalInspections) * 100).toFixed(1)) : 0;
        return {
            kpis: {
                activeProjects: activeProjectsCount,
                totalQCInspectors: Math.max(totalQCInspectors, allocations.length),
                currentlyActiveInspectors: activeSessions.length,
                availableQCInspectors: Math.max(0, Math.max(totalQCInspectors, allocations.length) - activeSessions.length),
                totalInspections,
                totalBundlesInspected: new Set(allSessions.map(s => s.bundleId).filter(Boolean)).size,
                totalPiecesChecked,
                totalVerifiedPieces,
                totalDefectivePieces,
                totalReworkPieces,
                totalRejectedPieces,
                openDefects,
                resolvedDefects,
                qcPassPercentage: passPercentage,
                qcFailurePercentage: failurePercentage
            },
            activeSessions,
            recentDefects: defects.slice(0, 10),
            recentSessions: allSessions.slice(0, 10)
        };
    }
    async getProjectQCReport(productionOrderId) {
        const order = await prisma_1.default.productionOrder.findUnique({
            where: { id: productionOrderId },
            include: {
                bundles: true,
                productionTasks: { include: { operation: true } }
            }
        });
        if (!order)
            throw new Error('Production Order not found');
        const [sessions, defects, allocations] = await Promise.all([
            this.repo.findSessions({ productionOrderId }),
            this.repo.findDefects({ productionOrderId }),
            this.repo.findAllocations({ productionOrderId })
        ]);
        const totalPiecesChecked = sessions.reduce((acc, s) => acc + s.totalChecked, 0);
        const verifiedPieces = sessions.reduce((acc, s) => acc + s.verifiedQty, 0);
        const defectivePieces = sessions.reduce((acc, s) => acc + s.defectiveQty, 0);
        const reworkPieces = sessions.reduce((acc, s) => acc + s.reworkQty, 0);
        const rejectedPieces = sessions.reduce((acc, s) => acc + s.rejectedQty, 0);
        const passCount = sessions.filter(s => s.overallResult === 'PASS').length;
        const passRate = sessions.length > 0 ? Number(((passCount / sessions.length) * 100).toFixed(1)) : 100;
        // Staff performance breakdown
        const staffMap = new Map();
        sessions.forEach(s => {
            const staffId = s.qcStaffId;
            if (!staffMap.has(staffId)) {
                staffMap.set(staffId, {
                    qcStaffName: s.qcStaff ? s.qcStaff.name : 'Inspector',
                    staffCode: s.qcStaff?.staffId || 'QC-001',
                    inspections: 0,
                    piecesChecked: 0,
                    defectsFound: 0,
                    durationMinutes: 0
                });
            }
            const st = staffMap.get(staffId);
            st.inspections += 1;
            st.piecesChecked += s.totalChecked;
            st.defectsFound += s.defectiveQty;
            st.durationMinutes += (s.durationMinutes || 0);
        });
        // Location breakdown
        const locationMap = new Map();
        sessions.forEach(s => {
            const locKey = `${s.unitName || 'Unit 1'} - ${s.position || 'A1'}`;
            if (!locationMap.has(locKey)) {
                locationMap.set(locKey, {
                    unitName: s.unitName || 'Unit 1',
                    position: s.position || 'A1',
                    inspections: 0,
                    defects: 0,
                    passes: 0
                });
            }
            const loc = locationMap.get(locKey);
            loc.inspections += 1;
            loc.defects += s.defectiveQty;
            if (s.overallResult === 'PASS')
                loc.passes += 1;
        });
        return {
            project: {
                orderNumber: order.orderNumber,
                buyerName: order.buyerName,
                styleName: order.styleName,
                styleNumber: order.styleNumber,
                plannedQuantity: order.plannedQuantity,
                plannedStartDate: order.plannedStartDate,
                plannedEndDate: order.plannedEndDate
            },
            summary: {
                totalInspections: sessions.length,
                totalBundlesInspected: new Set(sessions.map(s => s.bundleId).filter(Boolean)).size,
                totalPiecesChecked,
                verifiedPieces,
                defectivePieces,
                reworkPieces,
                rejectedPieces,
                passRate,
                failureRate: Number((100 - passRate).toFixed(1))
            },
            staffPerformance: Array.from(staffMap.values()),
            locationAnalysis: Array.from(locationMap.values()).map(l => ({
                ...l,
                passPercentage: l.inspections > 0 ? Number(((l.passes / l.inspections) * 100).toFixed(1)) : 100
            })),
            defects,
            sessions
        };
    }
    async getFactoryQCReport(filters = {}) {
        const [sessions, defects, allocations] = await Promise.all([
            this.repo.findSessions(filters, 1000),
            this.repo.findDefects(filters, 1000),
            this.repo.findAllocations({ status: 'ACTIVE' })
        ]);
        const totalInspections = sessions.length;
        const totalPiecesChecked = sessions.reduce((acc, s) => acc + s.totalChecked, 0);
        const verifiedPieces = sessions.reduce((acc, s) => acc + s.verifiedQty, 0);
        const defectivePieces = sessions.reduce((acc, s) => acc + s.defectiveQty, 0);
        const reworkPieces = sessions.reduce((acc, s) => acc + s.reworkQty, 0);
        const rejectedPieces = sessions.reduce((acc, s) => acc + s.rejectedQty, 0);
        // Defect Pareto by Category
        const categoryCount = {};
        defects.forEach(d => {
            categoryCount[d.categoryName] = (categoryCount[d.categoryName] || 0) + d.defectQty;
        });
        const defectPareto = Object.entries(categoryCount)
            .map(([name, count]) => ({ name, count }))
            .sort((a, b) => b.count - a.count);
        return {
            summary: {
                totalInspections,
                totalPiecesChecked,
                verifiedPieces,
                defectivePieces,
                reworkPieces,
                rejectedPieces,
                overallPassRate: totalInspections > 0 ? Number(((sessions.filter(s => s.overallResult === 'PASS').length / totalInspections) * 100).toFixed(1)) : 100
            },
            defectPareto,
            activeAllocationsCount: allocations.length,
            sessions: sessions.slice(0, 100),
            defects: defects.slice(0, 100)
        };
    }
    async getQCStaffAllocationReport(filters = {}) {
        const allocations = await this.repo.findAllocations(filters);
        const sessions = await this.repo.findSessions({}, 1000);
        return allocations.map(a => {
            const staffSessions = sessions.filter(s => s.qcStaffId === a.qcStaffId);
            const defectsCount = staffSessions.reduce((acc, s) => acc + s.defectiveQty, 0);
            const totalMinutes = staffSessions.reduce((acc, s) => acc + (s.durationMinutes || 0), 0);
            return {
                id: a.id,
                productionOrderId: a.productionOrderId,
                orderNumber: a.productionOrder?.orderNumber,
                buyerName: a.productionOrder?.buyerName,
                styleName: a.productionOrder?.styleName,
                qcStaffName: a.qcStaff?.name || 'Inspector',
                employeeCode: a.qcStaff?.staffId,
                nfcCardId: a.qcStaff?.nfcCardId,
                unitName: a.unitName || 'Unit 1',
                floorName: a.floor?.name || 'Floor 1',
                roomName: a.room?.name || 'Room 1',
                machineArea: a.machineArea || 'Area A',
                positions: a.positions,
                responsibilities: a.responsibilities,
                status: a.status,
                shiftName: a.shift?.shiftName || 'Morning Shift',
                startDate: a.startDate,
                endDate: a.endDate,
                totalInspections: staffSessions.length,
                totalDefectsIdentified: defectsCount,
                totalHoursLogged: Number((totalMinutes / 60).toFixed(1))
            };
        });
    }
    async getInspectionRules() {
        return this.repo.findInspectionRules();
    }
    async saveInspectionRule(data) {
        if (data.id) {
            return this.repo.updateInspectionRule(data.id, data);
        }
        return this.repo.createInspectionRule(data);
    }
}
exports.QCService = QCService;

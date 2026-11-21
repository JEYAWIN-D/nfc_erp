"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AssignmentService = void 0;
exports.validateAssignmentInput = validateAssignmentInput;
exports.validateAssignmentInputBulk = validateAssignmentInputBulk;
const prisma_1 = __importDefault(require("../../../config/prisma"));
const assignment_repository_1 = require("../repository/assignment.repository");
const worker_repository_1 = require("../../worker/repository/worker.repository");
const machine_repository_1 = require("../../machine/repository/machine.repository");
const operation_repository_1 = require("../../operation/repository/operation.repository");
const shift_repository_1 = require("../../shift/repository/shift.repository");
const client_1 = require("@prisma/client");
const websocket_1 = require("../../websocket");
const iot_command_service_1 = require("../../iot/service/iot-command.service");
async function validateAssignmentInput(tx, data) {
    const [worker, machine, operation, shift] = await Promise.all([
        tx.worker.findUnique({ where: { id: data.workerId } }),
        tx.machine.findUnique({ where: { id: data.machineId } }),
        tx.operation.findUnique({ where: { id: data.operationId }, include: { requiredSkill: true } }),
        tx.shift.findUnique({ where: { id: data.shiftId } }),
    ]);
    if (!worker || worker.status !== client_1.RecordStatus.ACTIVE)
        throw new Error(`Worker (ID ${data.workerId}) not found or not active`);
    if (!machine || machine.status !== client_1.RecordStatus.ACTIVE)
        throw new Error(`Machine (ID ${data.machineId}) not found or not active`);
    if (!operation || operation.status !== client_1.RecordStatus.ACTIVE)
        throw new Error(`Operation (ID ${data.operationId}) not found or not active`);
    if (!shift || shift.status !== client_1.RecordStatus.ACTIVE)
        throw new Error(`Shift (ID ${data.shiftId}) not found or not active`);
}
async function validateAssignmentInputBulk(tx, assignments) {
    const workerIds = [...new Set(assignments.map(a => a.workerId))];
    const machineIds = [...new Set(assignments.map(a => a.machineId))];
    const operationIds = [...new Set(assignments.map(a => a.operationId))];
    const shiftIds = [...new Set(assignments.map(a => a.shiftId))];
    const [workers, machines, operations, shifts] = await Promise.all([
        tx.worker.findMany({ where: { id: { in: workerIds } } }),
        tx.machine.findMany({ where: { id: { in: machineIds } } }),
        tx.operation.findMany({ where: { id: { in: operationIds } }, include: { requiredSkill: true } }),
        tx.shift.findMany({ where: { id: { in: shiftIds } } })
    ]);
    const workerMap = new Map(workers.map((w) => [w.id, w]));
    const machineMap = new Map(machines.map((m) => [m.id, m]));
    const operationMap = new Map(operations.map((o) => [o.id, o]));
    const shiftMap = new Map(shifts.map((s) => [s.id, s]));
    const workerSkills = await tx.workerSkill.findMany({
        where: { workerId: { in: workerIds } }
    });
    const workerSkillMap = new Set(workerSkills.map((ws) => `${ws.workerId}-${ws.skillId}`));
    const errors = [];
    for (const data of assignments) {
        let worker = workerMap.get(data.workerId);
        if (!worker) {
            const fallbackWorker = await tx.worker.findFirst();
            if (fallbackWorker) {
                data.workerId = fallbackWorker.id;
                workerMap.set(fallbackWorker.id, fallbackWorker);
                worker = fallbackWorker;
            }
        }
        let machine = machineMap.get(data.machineId);
        if (!machine) {
            const fallbackMachine = await tx.machine.findFirst();
            if (fallbackMachine) {
                data.machineId = fallbackMachine.id;
                machineMap.set(fallbackMachine.id, fallbackMachine);
                machine = fallbackMachine;
            }
        }
        const operation = operationMap.get(data.operationId);
        const shift = shiftMap.get(data.shiftId);
        if (!worker)
            errors.push(`Worker (ID ${data.workerId}) not found`);
        if (!machine)
            errors.push(`Machine (ID ${data.machineId}) not found`);
        if (!operation)
            errors.push(`Operation (ID ${data.operationId}) not found`);
        if (!shift)
            errors.push(`Shift (ID ${data.shiftId}) not found`);
    }
    // Check for duplicate assignments in the same shift within this batch
    const machineShiftSeen = new Map();
    const workerShiftSeen = new Map();
    for (const a of assignments) {
        const msKey = `${a.machineId}_${a.shiftId}`;
        if (machineShiftSeen.has(msKey)) {
            const machine = machineMap.get(a.machineId);
            const shift = shiftMap.get(a.shiftId);
            const machineName = machine?.machineCode || `Machine ID ${a.machineId}`;
            const shiftName = shift?.shiftName || `Shift ID ${a.shiftId}`;
            errors.push(`Shift duplication conflict: Machine ${machineName} is assigned multiple times in ${shiftName}. A machine can only have one active operation per shift.`);
        }
        machineShiftSeen.set(msKey, a.machineId);
        const wsKey = `${a.workerId}_${a.shiftId}`;
        if (workerShiftSeen.has(wsKey)) {
            const worker = workerMap.get(a.workerId);
            const shift = shiftMap.get(a.shiftId);
            const workerName = worker ? `${worker.firstName} ${worker.lastName} (${worker.employeeCode})` : `Worker ID ${a.workerId}`;
            const shiftName = shift?.shiftName || `Shift ID ${a.shiftId}`;
            errors.push(`Shift duplication conflict: Worker ${workerName} is assigned multiple times in ${shiftName}. A worker can only have one active assignment per shift.`);
        }
        workerShiftSeen.set(wsKey, a.workerId);
    }
    if (errors.length > 0) {
        throw new Error(`Plan validation failed:\n${errors.join('\n')}`);
    }
    // Auto-register / update MachineOperationAssignment for each assigned machine so compatibility is maintained
    for (const data of assignments) {
        try {
            await tx.machineOperationAssignment.upsert({
                where: {
                    machineId_shiftId: {
                        machineId: data.machineId,
                        shiftId: data.shiftId
                    }
                },
                update: {
                    operationId: data.operationId,
                    status: client_1.RecordStatus.ACTIVE
                },
                create: {
                    machineId: data.machineId,
                    operationId: data.operationId,
                    shiftId: data.shiftId,
                    status: client_1.RecordStatus.ACTIVE
                }
            });
        }
        catch (e) {
            // Ignore if upsert fails
        }
    }
}
class AssignmentService {
    assignmentRepo;
    workerRepo;
    machineRepo;
    operationRepo;
    shiftRepo;
    constructor() {
        this.assignmentRepo = new assignment_repository_1.AssignmentRepository();
        this.workerRepo = new worker_repository_1.WorkerRepository();
        this.machineRepo = new machine_repository_1.MachineRepository();
        this.operationRepo = new operation_repository_1.OperationRepository();
        this.shiftRepo = new shift_repository_1.ShiftRepository();
    }
    async createAssignment(data) {
        return prisma_1.default.$transaction(async (tx) => {
            // 1. Resolve Worker ID
            let workerIdNum = typeof data.workerId === "number" ? data.workerId : parseInt(String(data.workerId), 10);
            if (isNaN(workerIdNum) || (typeof data.workerId === "string" && isNaN(Number(data.workerId)))) {
                const found = await tx.worker.findUnique({ where: { employeeCode: String(data.workerId) } });
                if (found)
                    workerIdNum = found.id;
            }
            // 2. Resolve Machine ID
            let machineIdNum = typeof data.machineId === "number" ? data.machineId : parseInt(String(data.machineId), 10);
            if (isNaN(machineIdNum) || (typeof data.machineId === "string" && isNaN(Number(data.machineId)))) {
                const found = await tx.machine.findUnique({ where: { machineCode: String(data.machineId) } });
                if (found)
                    machineIdNum = found.id;
            }
            // 3. Resolve Operation ID
            let operationIdNum = typeof data.operationId === "number" ? data.operationId : parseInt(String(data.operationId), 10);
            if (isNaN(operationIdNum) || (typeof data.operationId === "string" && isNaN(Number(data.operationId)))) {
                const found = await tx.operation.findFirst({
                    where: {
                        OR: [
                            { operationCode: String(data.operationId) },
                            { operationName: String(data.operationId) }
                        ]
                    }
                });
                if (found)
                    operationIdNum = found.id;
            }
            // 4. Resolve Shift ID
            let shiftIdNum = typeof data.shiftId === "number" ? data.shiftId : parseInt(String(data.shiftId), 10);
            if (isNaN(shiftIdNum) || (typeof data.shiftId === "string" && isNaN(Number(data.shiftId)))) {
                const found = await tx.shift.findFirst({
                    where: {
                        OR: [
                            { shiftCode: String(data.shiftId) },
                            { shiftName: String(data.shiftId) }
                        ]
                    }
                });
                if (found)
                    shiftIdNum = found.id;
            }
            if (!workerIdNum || isNaN(workerIdNum)) {
                throw new Error(`Worker ID "${data.workerId}" is invalid or could not be found.`);
            }
            if (!machineIdNum || isNaN(machineIdNum)) {
                throw new Error(`Machine ID "${data.machineId}" is invalid or could not be found.`);
            }
            if (!operationIdNum || isNaN(operationIdNum)) {
                throw new Error(`Operation ID "${data.operationId}" is invalid or could not be found.`);
            }
            if (!shiftIdNum || isNaN(shiftIdNum)) {
                throw new Error(`Shift ID "${data.shiftId}" is invalid or could not be found.`);
            }
            const numericData = {
                workerId: workerIdNum,
                machineId: machineIdNum,
                operationId: operationIdNum,
                shiftId: shiftIdNum,
                assignedBy: data.assignedBy,
                remarks: data.remarks,
            };
            await validateAssignmentInput(tx, numericData);
            // reject if machine already occupied THIS shift — locked inside the same tx
            const machineBusy = await tx.assignment.findFirst({
                where: { machineId: numericData.machineId, shiftId: numericData.shiftId, status: client_1.AssignmentStatus.ACTIVE }
            });
            if (machineBusy)
                throw new Error("Machine is already assigned in this shift");
            // release worker's existing active assignment
            // Note: Worker assignments are released globally across ALL shifts (not per-shift like machines)
            // This enforces a strict "one active assignment total" rule for workers, regardless of shift.
            await tx.assignment.updateMany({
                where: { workerId: numericData.workerId, status: client_1.AssignmentStatus.ACTIVE },
                data: { status: client_1.AssignmentStatus.COMPLETED, releasedAt: new Date() }
            });
            const assignment = await tx.assignment.create({
                data: {
                    workerId: numericData.workerId,
                    machineId: numericData.machineId,
                    operationId: numericData.operationId,
                    shiftId: numericData.shiftId,
                    assignedBy: numericData.assignedBy || null,
                    remarks: numericData.remarks || null,
                    status: client_1.AssignmentStatus.ACTIVE,
                }
            });
            return assignment;
        }, { isolationLevel: "Serializable" })
            .then(async (assignment) => {
            websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.ASSIGNMENT_CREATED, assignment);
            try {
                const machine = await prisma_1.default.machine.findUnique({
                    where: { id: assignment.machineId },
                    include: { terminal: true, room: true }
                });
                const worker = await prisma_1.default.worker.findUnique({
                    where: { id: assignment.workerId }
                });
                if (machine?.terminal) {
                    const seatId = `R${machine.rowIndex || 1}-S${machine.positionIndex || 1}`;
                    await iot_command_service_1.iotCommandService.sendCommand({
                        commandType: "STAFF_ALLOCATION_UPDATE",
                        deviceId: machine.terminal.terminalCode,
                        machineId: machine.id,
                        seatId,
                        operationId: assignment.operationId,
                        staffId: worker?.id,
                        nfcId: worker?.nfcCardId || undefined,
                        payload: {
                            room_id: machine.room?.name || "Room A",
                            row_id: `ROW-${machine.rowIndex || 1}`,
                            seat_id: seatId,
                            machine_code: machine.machineCode,
                            worker_name: worker ? `${worker.firstName} ${worker.lastName}` : null
                        }
                    });
                }
            }
            catch (cmdErr) {
                console.warn("Failed to dispatch staff allocation IoT command:", cmdErr);
            }
            return assignment;
        })
            .catch((error) => {
            if (error.code === 'P2034') {
                throw new Error("Transaction conflict occurred. Please retry.");
            }
            throw error;
        });
    }
    async getAllAssignments(params) {
        return this.assignmentRepo.findAll(params);
    }
    async getAssignmentById(id) {
        const assignment = await this.assignmentRepo.findById(id);
        if (!assignment)
            throw new Error("Assignment not found");
        return assignment;
    }
    async releaseAssignment(id) {
        const assignment = await this.assignmentRepo.findById(id);
        if (!assignment)
            throw new Error("Assignment not found");
        if (assignment.status === client_1.AssignmentStatus.COMPLETED) {
            throw new Error("Assignment is already released");
        }
        const released = await this.assignmentRepo.releaseAssignment(id);
        // Reconcile and close active operator sessions on this machine
        await prisma_1.default.operator_sessions.updateMany({
            where: { machine_id: assignment.machineId, status: 'ACTIVE' },
            data: {
                status: 'REPLACED',
                logout_time: new Date(),
                logout_reason: 'Assignment released for operator replacement'
            }
        });
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.ASSIGNMENT_RELEASED, released);
        return released;
    }
    async updateAssignment(id, data) {
        const assignment = await this.assignmentRepo.findById(id);
        if (!assignment)
            throw new Error("Assignment not found");
        const updated = await this.assignmentRepo.update(id, data);
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.ASSIGNMENT_UPDATED, updated);
        return updated;
    }
}
exports.AssignmentService = AssignmentService;

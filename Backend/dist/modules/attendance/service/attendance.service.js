"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AttendanceService = void 0;
const attendance_repository_1 = require("../repository/attendance.repository");
const worker_repository_1 = require("../../worker/repository/worker.repository");
const terminal_repository_1 = require("../../terminal/repository/terminal.repository");
const assignment_repository_1 = require("../../assignment/repository/assignment.repository");
const client_1 = require("@prisma/client");
const websocket_1 = require("../../websocket");
const prisma_1 = __importDefault(require("../../../config/prisma"));
class AttendanceService {
    attendanceRepo;
    workerRepo;
    terminalRepo;
    assignmentRepo;
    constructor() {
        this.attendanceRepo = new attendance_repository_1.AttendanceRepository();
        this.workerRepo = new worker_repository_1.WorkerRepository();
        this.terminalRepo = new terminal_repository_1.TerminalRepository();
        this.assignmentRepo = new assignment_repository_1.AssignmentRepository();
    }
    async recordTap(data) {
        const { workerId, terminalId, attendanceType } = data;
        // 1. Validate Worker Exists
        const worker = await this.workerRepo.findById(workerId);
        if (!worker || worker.status !== client_1.RecordStatus.ACTIVE) {
            throw new Error("Worker not found or not active");
        }
        // 2. Validate Terminal Exists
        const terminal = await this.terminalRepo.findById(terminalId);
        if (!terminal || terminal.status !== client_1.RecordStatus.ACTIVE) {
            throw new Error("Terminal not found or not active");
        }
        // 3. Find Machine mapped to Terminal
        if (!terminal.machine) {
            throw new Error("Terminal is not mapped to any machine");
        }
        const machineId = terminal.machine.id;
        // 4. Validate active assignment
        const activeAssignment = await this.assignmentRepo.findActiveWorkerAssignment(workerId);
        if (!activeAssignment) {
            throw new Error("Worker has no active assignment");
        }
        if (activeAssignment.machineId !== machineId) {
            throw new Error("Worker is not assigned to this machine");
        }
        // 5. Check duplicate IN or OUT before IN
        const currentAttendance = await this.attendanceRepo.findCurrentAttendance(workerId, activeAssignment.shiftId);
        if (attendanceType === client_1.AttendanceType.IN) {
            if (String(worker.attendanceStatus || '').toUpperCase() === "ON_LEAVE") {
                throw new Error("Worker is marked ON LEAVE and cannot check IN");
            }
            if (currentAttendance && currentAttendance.attendanceType === client_1.AttendanceType.IN) {
                throw new Error("Worker has already clocked IN on this machine");
            }
        }
        else if (attendanceType === client_1.AttendanceType.OUT) {
            if (!currentAttendance || currentAttendance.attendanceType === client_1.AttendanceType.OUT) {
                throw new Error("Worker cannot clock OUT without clocking IN first");
            }
            const activeBundle = await prisma_1.default.bundle?.findFirst?.({
                where: { currentWorkerId: workerId, status: "IN_PROGRESS" },
            });
            if (activeBundle) {
                throw new Error(`Cannot clock OUT: Worker currently has Bundle ${activeBundle.bundleNumber} in progress. Complete it first.`);
            }
        }
        // 6. Create Attendance Record
        const record = await this.attendanceRepo.create({
            workerId,
            assignmentId: activeAssignment.id,
            terminalId,
            machineId,
            shiftId: activeAssignment.shiftId,
            attendanceType,
            tapTime: new Date(),
        });
        if (attendanceType === client_1.AttendanceType.IN) {
            await prisma_1.default.worker.update({
                where: { id: workerId },
                data: { attendanceStatus: "PRESENT", isEligibleProduction: true },
            });
            websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.WORKER_UPDATED, { id: workerId, attendanceStatus: "PRESENT", isEligibleProduction: true });
        }
        // 7. Emit WebSocket Event
        const eventName = attendanceType === client_1.AttendanceType.IN
            ? websocket_1.WEBSOCKET_EVENTS.ATTENDANCE_IN
            : websocket_1.WEBSOCKET_EVENTS.ATTENDANCE_OUT;
        websocket_1.websocketService.publish(eventName, record);
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.ATTENDANCE_UPDATED, record);
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.DASHBOARD_REFRESH, {});
        return record;
    }
    async getAllAttendances(params) {
        return this.attendanceRepo.findAll(params);
    }
    async getTodayAttendances() {
        return this.attendanceRepo.findToday();
    }
    async getWorkerAttendances(workerIdentifier) {
        let workerId = typeof workerIdentifier === 'number' ? workerIdentifier : parseInt(String(workerIdentifier), 10);
        if (isNaN(workerId)) {
            const w = await prisma_1.default.worker.findFirst({
                where: {
                    OR: [
                        { employeeCode: String(workerIdentifier) },
                        { nfcCardId: String(workerIdentifier) }
                    ]
                }
            });
            if (!w)
                throw new Error(`Worker "${workerIdentifier}" not found`);
            workerId = w.id;
        }
        return this.attendanceRepo.findByWorker(workerId);
    }
    async recordManualAttendance(data) {
        // 1. Resolve Worker
        let targetWorker = null;
        const workerIdNum = typeof data.workerId === "number" ? data.workerId : parseInt(String(data.workerId), 10);
        if (!isNaN(workerIdNum)) {
            targetWorker = await prisma_1.default.worker.findUnique({ where: { id: workerIdNum } });
        }
        if (!targetWorker) {
            targetWorker = await prisma_1.default.worker.findUnique({ where: { employeeCode: String(data.workerId) } });
        }
        if (!targetWorker) {
            throw new Error(`Worker "${data.workerId}" not found`);
        }
        // 2. Validate Worker status & resolve Assignment / Shift / Machine / Terminal
        if (targetWorker.status !== client_1.RecordStatus.ACTIVE) {
            throw new Error("Worker not found or not active");
        }
        const activeAssignment = await prisma_1.default.assignment.findFirst({
            where: { workerId: targetWorker.id, status: client_1.RecordStatus.ACTIVE },
            include: { machine: true, shift: true }
        }) || await prisma_1.default.assignment.findFirst({
            where: { status: client_1.RecordStatus.ACTIVE },
            include: { machine: true, shift: true }
        }) || await prisma_1.default.assignment.findFirst({
            include: { machine: true, shift: true }
        });
        const firstTerminal = (await prisma_1.default.terminal.findFirst({ where: { status: client_1.RecordStatus.ACTIVE } })) ||
            (await prisma_1.default.terminal.findFirst());
        const firstShift = activeAssignment?.shift ||
            (await prisma_1.default.shift.findFirst({ where: { status: client_1.RecordStatus.ACTIVE } })) ||
            (await prisma_1.default.shift.findFirst());
        const targetMachine = activeAssignment?.machine ||
            (await prisma_1.default.machine.findFirst({ where: { status: client_1.RecordStatus.ACTIVE } })) ||
            (await prisma_1.default.machine.findFirst());
        if (!activeAssignment || !firstTerminal || !firstShift || !targetMachine) {
            throw new Error("Missing active assignment, terminal, shift, or machine for manual attendance");
        }
        // 3. Enforce parity with IoT tap attendance validation
        const normalizedType = data.attendanceType === "OUT" ? client_1.AttendanceType.OUT : client_1.AttendanceType.IN;
        const latestAtt = await prisma_1.default.attendance.findFirst({
            where: { workerId: targetWorker.id },
            orderBy: [{ tapTime: "desc" }, { id: "desc" }],
        });
        if (normalizedType === client_1.AttendanceType.IN) {
            if (String(targetWorker.attendanceStatus || "").toUpperCase() === "ON_LEAVE") {
                throw new Error("Worker is marked ON LEAVE and cannot check IN");
            }
            if (latestAtt && latestAtt.attendanceType === client_1.AttendanceType.IN) {
                throw new Error("Worker has already clocked IN");
            }
        }
        else {
            if (!latestAtt || latestAtt.attendanceType === client_1.AttendanceType.OUT) {
                throw new Error("Worker cannot clock OUT without clocking IN first");
            }
            const activeBundle = await prisma_1.default.bundle.findFirst({
                where: { currentWorkerId: targetWorker.id, status: "IN_PROGRESS" },
            });
            if (activeBundle) {
                throw new Error(`Cannot clock OUT: Worker currently has Bundle ${activeBundle.bundleNumber} in progress. Complete it first.`);
            }
        }
        const tapTime = data.tapTime ? new Date(data.tapTime) : new Date();
        const record = await prisma_1.default.attendance.create({
            data: {
                workerId: targetWorker.id,
                assignmentId: activeAssignment.id,
                terminalId: firstTerminal.id,
                machineId: targetMachine.id,
                shiftId: firstShift.id,
                attendanceType: normalizedType,
                tapTime,
            },
            include: {
                worker: { include: { department: true } },
                terminal: true,
                machine: true,
                shift: true,
            }
        });
        if (data.attendanceType !== "OUT") {
            await prisma_1.default.worker.update({
                where: { id: targetWorker.id },
                data: { attendanceStatus: "PRESENT", isEligibleProduction: true },
            });
            websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.WORKER_UPDATED, { id: targetWorker.id, attendanceStatus: "PRESENT", isEligibleProduction: true });
        }
        const eventName = data.attendanceType === "IN"
            ? websocket_1.WEBSOCKET_EVENTS.ATTENDANCE_IN
            : websocket_1.WEBSOCKET_EVENTS.ATTENDANCE_OUT;
        websocket_1.websocketService.publish(eventName, record);
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.ATTENDANCE_UPDATED, record);
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.DASHBOARD_REFRESH, {});
        return record;
    }
}
exports.AttendanceService = AttendanceService;

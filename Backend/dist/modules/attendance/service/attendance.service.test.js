"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const attendance_service_1 = require("./attendance.service");
const client_1 = require("@prisma/client");
jest.mock("../../../config/prisma", () => ({
    __esModule: true,
    default: {
        worker: { update: jest.fn() },
        bundle: { findFirst: jest.fn() },
    },
}));
jest.mock("../../websocket", () => ({
    websocketService: {
        publish: jest.fn(),
    },
    WEBSOCKET_EVENTS: {
        ATTENDANCE_IN: "ATTENDANCE_IN",
        ATTENDANCE_OUT: "ATTENDANCE_OUT",
        ATTENDANCE_UPDATED: "ATTENDANCE_UPDATED",
    },
}));
describe("AttendanceService - State Machine & Business Logic", () => {
    let service;
    let mockAttendanceRepo;
    let mockWorkerRepo;
    let mockTerminalRepo;
    let mockAssignmentRepo;
    beforeEach(() => {
        service = new attendance_service_1.AttendanceService();
        mockAttendanceRepo = service.attendanceRepo = {
            findCurrentAttendance: jest.fn(),
            create: jest.fn(),
            findAll: jest.fn(),
            findToday: jest.fn(),
            findByWorker: jest.fn(),
        };
        mockWorkerRepo = service.workerRepo = {
            findById: jest.fn(),
        };
        mockTerminalRepo = service.terminalRepo = {
            findById: jest.fn(),
        };
        mockAssignmentRepo = service.assignmentRepo = {
            findActiveWorkerAssignment: jest.fn(),
        };
    });
    const baseWorker = { id: 10, employeeCode: "EMP-001", status: client_1.RecordStatus.ACTIVE };
    const baseTerminal = { id: 20, terminalCode: "TERM-001", status: client_1.RecordStatus.ACTIVE, machine: { id: 30, machineCode: "M-001" } };
    const baseAssignment = { id: 40, workerId: 10, machineId: 30, shiftId: 5, status: "ACTIVE" };
    it("TC-FDB-01: Successfully clocks IN worker with active machine assignment", async () => {
        mockWorkerRepo.findById.mockResolvedValue(baseWorker);
        mockTerminalRepo.findById.mockResolvedValue(baseTerminal);
        mockAssignmentRepo.findActiveWorkerAssignment.mockResolvedValue(baseAssignment);
        mockAttendanceRepo.findCurrentAttendance.mockResolvedValue(null); // No prior attendance
        mockAttendanceRepo.create.mockResolvedValue({ id: 100, attendanceType: client_1.AttendanceType.IN });
        const result = await service.recordTap({
            workerId: 10,
            terminalId: 20,
            attendanceType: client_1.AttendanceType.IN,
        });
        expect(result).toBeDefined();
        expect(mockAttendanceRepo.create).toHaveBeenCalledWith(expect.objectContaining({
            workerId: 10,
            assignmentId: 40,
            machineId: 30,
            attendanceType: client_1.AttendanceType.IN,
        }));
    });
    it("TC-FDB-02: Strictly rejects duplicate clock IN if worker already clocked IN", async () => {
        mockWorkerRepo.findById.mockResolvedValue(baseWorker);
        mockTerminalRepo.findById.mockResolvedValue(baseTerminal);
        mockAssignmentRepo.findActiveWorkerAssignment.mockResolvedValue(baseAssignment);
        mockAttendanceRepo.findCurrentAttendance.mockResolvedValue({
            id: 99,
            attendanceType: client_1.AttendanceType.IN,
        });
        await expect(service.recordTap({
            workerId: 10,
            terminalId: 20,
            attendanceType: client_1.AttendanceType.IN,
        })).rejects.toThrow("Worker has already clocked IN on this machine");
    });
    it("TC-FDB-03: Strictly rejects clock OUT if worker has not clocked IN first", async () => {
        mockWorkerRepo.findById.mockResolvedValue(baseWorker);
        mockTerminalRepo.findById.mockResolvedValue(baseTerminal);
        mockAssignmentRepo.findActiveWorkerAssignment.mockResolvedValue(baseAssignment);
        mockAttendanceRepo.findCurrentAttendance.mockResolvedValue(null); // Never clocked IN
        await expect(service.recordTap({
            workerId: 10,
            terminalId: 20,
            attendanceType: client_1.AttendanceType.OUT,
        })).rejects.toThrow("Worker cannot clock OUT without clocking IN first");
    });
    it("TC-FDB-04: Successfully clocks OUT worker who is currently clocked IN", async () => {
        mockWorkerRepo.findById.mockResolvedValue(baseWorker);
        mockTerminalRepo.findById.mockResolvedValue(baseTerminal);
        mockAssignmentRepo.findActiveWorkerAssignment.mockResolvedValue(baseAssignment);
        mockAttendanceRepo.findCurrentAttendance.mockResolvedValue({
            id: 99,
            attendanceType: client_1.AttendanceType.IN,
        });
        mockAttendanceRepo.create.mockResolvedValue({ id: 101, attendanceType: client_1.AttendanceType.OUT });
        const result = await service.recordTap({
            workerId: 10,
            terminalId: 20,
            attendanceType: client_1.AttendanceType.OUT,
        });
        expect(result).toBeDefined();
        expect(mockAttendanceRepo.create).toHaveBeenCalledWith(expect.objectContaining({
            workerId: 10,
            attendanceType: client_1.AttendanceType.OUT,
        }));
    });
    it("TC-FDB-05: Rejects clock-in if worker has no active machine assignment", async () => {
        mockWorkerRepo.findById.mockResolvedValue(baseWorker);
        mockTerminalRepo.findById.mockResolvedValue(baseTerminal);
        mockAssignmentRepo.findActiveWorkerAssignment.mockResolvedValue(null);
        await expect(service.recordTap({
            workerId: 10,
            terminalId: 20,
            attendanceType: client_1.AttendanceType.IN,
        })).rejects.toThrow("Worker has no active assignment");
    });
    it("TC-FDB-06: Rejects clock-in if worker is assigned to a different machine", async () => {
        mockWorkerRepo.findById.mockResolvedValue(baseWorker);
        mockTerminalRepo.findById.mockResolvedValue(baseTerminal); // Machine ID 30
        mockAssignmentRepo.findActiveWorkerAssignment.mockResolvedValue({
            ...baseAssignment,
            machineId: 999, // Assigned to machine 999, not 30
        });
        await expect(service.recordTap({
            workerId: 10,
            terminalId: 20,
            attendanceType: client_1.AttendanceType.IN,
        })).rejects.toThrow("Worker is not assigned to this machine");
    });
});

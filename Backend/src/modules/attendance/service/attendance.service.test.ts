import { AttendanceService } from "./attendance.service";
import { AttendanceType, RecordStatus } from "@prisma/client";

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
  let service: AttendanceService;
  let mockAttendanceRepo: any;
  let mockWorkerRepo: any;
  let mockTerminalRepo: any;
  let mockAssignmentRepo: any;

  beforeEach(() => {
    service = new AttendanceService();
    mockAttendanceRepo = (service as any).attendanceRepo = {
      findCurrentAttendance: jest.fn(),
      create: jest.fn(),
      findAll: jest.fn(),
      findToday: jest.fn(),
      findByWorker: jest.fn(),
    };
    mockWorkerRepo = (service as any).workerRepo = {
      findById: jest.fn(),
    };
    mockTerminalRepo = (service as any).terminalRepo = {
      findById: jest.fn(),
    };
    mockAssignmentRepo = (service as any).assignmentRepo = {
      findActiveWorkerAssignment: jest.fn(),
    };
  });

  const baseWorker = { id: 10, employeeCode: "EMP-001", status: RecordStatus.ACTIVE };
  const baseTerminal = { id: 20, terminalCode: "TERM-001", status: RecordStatus.ACTIVE, machine: { id: 30, machineCode: "M-001" } };
  const baseAssignment = { id: 40, workerId: 10, machineId: 30, shiftId: 5, status: "ACTIVE" };

  it("TC-FDB-01: Successfully clocks IN worker with active machine assignment", async () => {
    mockWorkerRepo.findById.mockResolvedValue(baseWorker);
    mockTerminalRepo.findById.mockResolvedValue(baseTerminal);
    mockAssignmentRepo.findActiveWorkerAssignment.mockResolvedValue(baseAssignment);
    mockAttendanceRepo.findCurrentAttendance.mockResolvedValue(null); // No prior attendance
    mockAttendanceRepo.create.mockResolvedValue({ id: 100, attendanceType: AttendanceType.IN });

    const result = await service.recordTap({
      workerId: 10,
      terminalId: 20,
      attendanceType: AttendanceType.IN,
    });

    expect(result).toBeDefined();
    expect(mockAttendanceRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        workerId: 10,
        assignmentId: 40,
        machineId: 30,
        attendanceType: AttendanceType.IN,
      })
    );
  });

  it("TC-FDB-02: Strictly rejects duplicate clock IN if worker already clocked IN", async () => {
    mockWorkerRepo.findById.mockResolvedValue(baseWorker);
    mockTerminalRepo.findById.mockResolvedValue(baseTerminal);
    mockAssignmentRepo.findActiveWorkerAssignment.mockResolvedValue(baseAssignment);
    mockAttendanceRepo.findCurrentAttendance.mockResolvedValue({
      id: 99,
      attendanceType: AttendanceType.IN,
    });

    await expect(
      service.recordTap({
        workerId: 10,
        terminalId: 20,
        attendanceType: AttendanceType.IN,
      })
    ).rejects.toThrow("Worker has already clocked IN on this machine");
  });

  it("TC-FDB-03: Strictly rejects clock OUT if worker has not clocked IN first", async () => {
    mockWorkerRepo.findById.mockResolvedValue(baseWorker);
    mockTerminalRepo.findById.mockResolvedValue(baseTerminal);
    mockAssignmentRepo.findActiveWorkerAssignment.mockResolvedValue(baseAssignment);
    mockAttendanceRepo.findCurrentAttendance.mockResolvedValue(null); // Never clocked IN

    await expect(
      service.recordTap({
        workerId: 10,
        terminalId: 20,
        attendanceType: AttendanceType.OUT,
      })
    ).rejects.toThrow("Worker cannot clock OUT without clocking IN first");
  });

  it("TC-FDB-04: Successfully clocks OUT worker who is currently clocked IN", async () => {
    mockWorkerRepo.findById.mockResolvedValue(baseWorker);
    mockTerminalRepo.findById.mockResolvedValue(baseTerminal);
    mockAssignmentRepo.findActiveWorkerAssignment.mockResolvedValue(baseAssignment);
    mockAttendanceRepo.findCurrentAttendance.mockResolvedValue({
      id: 99,
      attendanceType: AttendanceType.IN,
    });
    mockAttendanceRepo.create.mockResolvedValue({ id: 101, attendanceType: AttendanceType.OUT });

    const result = await service.recordTap({
      workerId: 10,
      terminalId: 20,
      attendanceType: AttendanceType.OUT,
    });

    expect(result).toBeDefined();
    expect(mockAttendanceRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        workerId: 10,
        attendanceType: AttendanceType.OUT,
      })
    );
  });

  it("TC-FDB-05: Rejects clock-in if worker has no active machine assignment", async () => {
    mockWorkerRepo.findById.mockResolvedValue(baseWorker);
    mockTerminalRepo.findById.mockResolvedValue(baseTerminal);
    mockAssignmentRepo.findActiveWorkerAssignment.mockResolvedValue(null);

    await expect(
      service.recordTap({
        workerId: 10,
        terminalId: 20,
        attendanceType: AttendanceType.IN,
      })
    ).rejects.toThrow("Worker has no active assignment");
  });

  it("TC-FDB-06: Rejects clock-in if worker is assigned to a different machine", async () => {
    mockWorkerRepo.findById.mockResolvedValue(baseWorker);
    mockTerminalRepo.findById.mockResolvedValue(baseTerminal); // Machine ID 30
    mockAssignmentRepo.findActiveWorkerAssignment.mockResolvedValue({
      ...baseAssignment,
      machineId: 999, // Assigned to machine 999, not 30
    });

    await expect(
      service.recordTap({
        workerId: 10,
        terminalId: 20,
        attendanceType: AttendanceType.IN,
      })
    ).rejects.toThrow("Worker is not assigned to this machine");
  });
});


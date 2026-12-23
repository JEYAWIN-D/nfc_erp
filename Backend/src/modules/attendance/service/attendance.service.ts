import { AttendanceRepository } from "../repository/attendance.repository";
import { TapAttendanceDto, AttendanceSearchParams } from "../types/attendance.types";
import { WorkerRepository } from "../../worker/repository/worker.repository";
import { TerminalRepository } from "../../terminal/repository/terminal.repository";
import { AssignmentRepository } from "../../assignment/repository/assignment.repository";
import { AttendanceType, RecordStatus } from "@prisma/client";
import { websocketService, WEBSOCKET_EVENTS } from "../../websocket";
import prisma from "../../../config/prisma";

export class AttendanceService {
  private attendanceRepo: AttendanceRepository;
  private workerRepo: WorkerRepository;
  private terminalRepo: TerminalRepository;
  private assignmentRepo: AssignmentRepository;

  constructor() {
    this.attendanceRepo = new AttendanceRepository();
    this.workerRepo = new WorkerRepository();
    this.terminalRepo = new TerminalRepository();
    this.assignmentRepo = new AssignmentRepository();
  }

  async recordTap(data: TapAttendanceDto) {
    const { workerId, terminalId, attendanceType } = data;

    // 1. Validate Worker Exists
    const worker = await this.workerRepo.findById(workerId);
    if (!worker || worker.status !== RecordStatus.ACTIVE) {
      throw new Error("Worker not found or not active");
    }

    // 2. Validate Terminal Exists
    const terminal = await this.terminalRepo.findById(terminalId);
    if (!terminal || terminal.status !== RecordStatus.ACTIVE) {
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

    if (attendanceType === AttendanceType.IN) {
      if (String((worker as any).attendanceStatus || '').toUpperCase() === "ON_LEAVE") {
        throw new Error("Worker is marked ON LEAVE and cannot check IN");
      }
      if (currentAttendance && currentAttendance.attendanceType === AttendanceType.IN) {
        throw new Error("Worker has already clocked IN on this machine");
      }
    } else if (attendanceType === AttendanceType.OUT) {
      if (!currentAttendance || currentAttendance.attendanceType === AttendanceType.OUT) {
        throw new Error("Worker cannot clock OUT without clocking IN first");
      }
      const activeBundle = await prisma.bundle?.findFirst?.({
        where: { currentWorkerId: workerId, status: "IN_PROGRESS" },
      });
      if (activeBundle) {
        throw new Error(
          `Cannot clock OUT: Worker currently has Bundle ${activeBundle.bundleNumber} in progress. Complete it first.`
        );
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

    if (attendanceType === AttendanceType.IN) {
      await prisma.worker.update({
        where: { id: workerId },
        data: { attendanceStatus: "PRESENT", isEligibleProduction: true },
      });
      websocketService.publish(WEBSOCKET_EVENTS.WORKER_UPDATED, { id: workerId, attendanceStatus: "PRESENT", isEligibleProduction: true });
    }

    // 7. Emit WebSocket Event
    const eventName = attendanceType === AttendanceType.IN 
      ? WEBSOCKET_EVENTS.ATTENDANCE_IN 
      : WEBSOCKET_EVENTS.ATTENDANCE_OUT;
      
    websocketService.publish(eventName, record);
    websocketService.publish(WEBSOCKET_EVENTS.ATTENDANCE_UPDATED, record);
    websocketService.publish(WEBSOCKET_EVENTS.DASHBOARD_REFRESH, {});

    return record;
  }

  async getAllAttendances(params: AttendanceSearchParams) {
    return this.attendanceRepo.findAll(params);
  }

  async getTodayAttendances() {
    return this.attendanceRepo.findToday();
  }

  async getWorkerAttendances(workerIdentifier: number | string) {
    let workerId = typeof workerIdentifier === 'number' ? workerIdentifier : parseInt(String(workerIdentifier), 10);
    if (isNaN(workerId)) {
      const w = await prisma.worker.findFirst({
        where: {
          OR: [
            { employeeCode: String(workerIdentifier) },
            { nfcCardId: String(workerIdentifier) }
          ]
        }
      });
      if (!w) throw new Error(`Worker "${workerIdentifier}" not found`);
      workerId = w.id;
    }
    return this.attendanceRepo.findByWorker(workerId);
  }

  async recordManualAttendance(data: {
    workerId: number | string;
    attendanceType: "IN" | "OUT";
    tapTime?: string;
    shiftId?: number | string;
    machineId?: number | string;
    remarks?: string;
  }) {
    // 1. Resolve Worker
    let targetWorker = null;
    const workerIdNum = typeof data.workerId === "number" ? data.workerId : parseInt(String(data.workerId), 10);
    if (!isNaN(workerIdNum)) {
      targetWorker = await prisma.worker.findUnique({ where: { id: workerIdNum } });
    }
    if (!targetWorker) {
      targetWorker = await prisma.worker.findUnique({ where: { employeeCode: String(data.workerId) } });
    }
    if (!targetWorker) {
      throw new Error(`Worker "${data.workerId}" not found`);
    }

    // 2. Validate Worker status & resolve Assignment / Shift / Machine / Terminal
    if (targetWorker.status !== RecordStatus.ACTIVE) {
      throw new Error("Worker not found or not active");
    }

    const activeAssignment = await prisma.assignment.findFirst({
      where: { workerId: targetWorker.id, status: RecordStatus.ACTIVE },
      include: { machine: true, shift: true }
    }) || await prisma.assignment.findFirst({
      where: { status: RecordStatus.ACTIVE },
      include: { machine: true, shift: true }
    }) || await prisma.assignment.findFirst({
      include: { machine: true, shift: true }
    });

    const firstTerminal =
      (await prisma.terminal.findFirst({ where: { status: RecordStatus.ACTIVE } })) ||
      (await prisma.terminal.findFirst());
    const firstShift =
      activeAssignment?.shift ||
      (await prisma.shift.findFirst({ where: { status: RecordStatus.ACTIVE } })) ||
      (await prisma.shift.findFirst());
    const targetMachine =
      activeAssignment?.machine ||
      (await prisma.machine.findFirst({ where: { status: RecordStatus.ACTIVE } })) ||
      (await prisma.machine.findFirst());

    if (!activeAssignment || !firstTerminal || !firstShift || !targetMachine) {
      throw new Error("Missing active assignment, terminal, shift, or machine for manual attendance");
    }

    // 3. Enforce parity with IoT tap attendance validation
    const normalizedType = data.attendanceType === "OUT" ? AttendanceType.OUT : AttendanceType.IN;
    const latestAtt = await prisma.attendance.findFirst({
      where: { workerId: targetWorker.id },
      orderBy: [{ tapTime: "desc" }, { id: "desc" }],
    });

    if (normalizedType === AttendanceType.IN) {
      if (String((targetWorker as any).attendanceStatus || "").toUpperCase() === "ON_LEAVE") {
        throw new Error("Worker is marked ON LEAVE and cannot check IN");
      }
      if (latestAtt && latestAtt.attendanceType === AttendanceType.IN) {
        throw new Error("Worker has already clocked IN");
      }
    } else {
      if (!latestAtt || latestAtt.attendanceType === AttendanceType.OUT) {
        throw new Error("Worker cannot clock OUT without clocking IN first");
      }
      const activeBundle = await prisma.bundle.findFirst({
        where: { currentWorkerId: targetWorker.id, status: "IN_PROGRESS" },
      });
      if (activeBundle) {
        throw new Error(
          `Cannot clock OUT: Worker currently has Bundle ${activeBundle.bundleNumber} in progress. Complete it first.`
        );
      }
    }

    const tapTime = data.tapTime ? new Date(data.tapTime) : new Date();

    const record = await prisma.attendance.create({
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
      await prisma.worker.update({
        where: { id: targetWorker.id },
        data: { attendanceStatus: "PRESENT", isEligibleProduction: true },
      });
      websocketService.publish(WEBSOCKET_EVENTS.WORKER_UPDATED, { id: targetWorker.id, attendanceStatus: "PRESENT", isEligibleProduction: true });
    }

    const eventName = data.attendanceType === "IN" 
      ? WEBSOCKET_EVENTS.ATTENDANCE_IN 
      : WEBSOCKET_EVENTS.ATTENDANCE_OUT;
      
    websocketService.publish(eventName, record);
    websocketService.publish(WEBSOCKET_EVENTS.ATTENDANCE_UPDATED, record);
    websocketService.publish(WEBSOCKET_EVENTS.DASHBOARD_REFRESH, {});

    return record;
  }
}

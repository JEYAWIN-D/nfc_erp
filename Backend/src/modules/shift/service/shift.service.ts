import { ShiftRepository } from "../repository/shift.repository";
import { CreateShiftDto, UpdateShiftDto } from "../dto/shift.dto";
import { RecordStatus } from "@prisma/client";
import { ShiftSearchParams } from "../types/shift.types";

export class ShiftService {
  private repository = new ShiftRepository();

  private calculateHours(start: string, end: string): number {
    const [startH, startM] = start.split(":").map(Number);
    const [endH, endM] = end.split(":").map(Number);
    
    let diffMins = (endH * 60 + endM) - (startH * 60 + startM);
    // Overnight shift
    if (diffMins < 0) {
      diffMins += 24 * 60;
    }
    return diffMins / 60;
  }

  private calculateWorkingHours(startTime: string, endTime: string, breakStart?: string | null, breakEnd?: string | null): number {
    const totalHours = this.calculateHours(startTime, endTime);
    if (breakStart && breakEnd) {
      const breakHours = this.calculateHours(breakStart, breakEnd);
      return totalHours - breakHours;
    }
    return totalHours;
  }

  async create(data: CreateShiftDto) {
    const existingCode = await this.repository.findByCode(data.shiftCode);
    if (existingCode) {
      throw new Error("Shift Code already exists");
    }

    const existingName = await this.repository.findByName(data.shiftName);
    if (existingName) {
      throw new Error("Shift Name already exists");
    }

    const prisma = require("../../../config/prisma").default;
    const duplicateTiming = await prisma.shift.findFirst({
      where: {
        startTime: data.startTime,
        endTime: data.endTime,
        status: RecordStatus.ACTIVE
      }
    });
    if (duplicateTiming) {
      throw new Error(`An active shift (${duplicateTiming.shiftName}) already exists with identical working hours (${data.startTime} - ${data.endTime})`);
    }

    const workingHours = this.calculateWorkingHours(data.startTime, data.endTime, data.breakStart, data.breakEnd);

    const createPayload: any = { ...data, workingHours };
    if (!createPayload.workingDays) delete createPayload.workingDays;
    return await this.repository.create(createPayload);
  }

  async getAll(params: any) {
    return await this.repository.findAll(params as ShiftSearchParams);
  }

  async getById(id: number) {
    const shift = await this.repository.findById(id);
    if (!shift) {
      throw new Error("Shift not found");
    }
    return shift;
  }

  async update(id: number, data: UpdateShiftDto) {
    const shift = await this.repository.findById(id);
    if (!shift) {
      throw new Error("Shift not found");
    }

    if (data.shiftName && data.shiftName !== shift.shiftName) {
      const existingName = await this.repository.findByName(data.shiftName);
      if (existingName) {
        throw new Error("Shift Name already exists");
      }
    }

    // Re-calculate working hours if time fields are being updated
    const newStartTime = data.startTime ?? shift.startTime;
    const newEndTime = data.endTime ?? shift.endTime;
    const newBreakStart = data.breakStart === null ? null : (data.breakStart ?? shift.breakStart);
    const newBreakEnd = data.breakEnd === null ? null : (data.breakEnd ?? shift.breakEnd);
    
    const workingHours = this.calculateWorkingHours(newStartTime, newEndTime, newBreakStart, newBreakEnd);

    const updatePayload: any = { ...data, workingHours };
    if (data.workingDays === null) {
      delete updatePayload.workingDays;
    }
    return await this.repository.update(id, updatePayload);
  }

  async changeStatus(id: number, status: RecordStatus) {
    const shift = await this.repository.findById(id);
    if (!shift) {
      throw new Error("Shift not found");
    }
    return await this.repository.changeStatus(id, status);
  }

  async createHandover(dto: any) {
    const handoverCode = `HO-${Date.now().toString().slice(-6)}`;
    return this.repository.createHandover({
      handoverCode,
      shiftId: Number(dto.shiftId),
      fromShiftId: dto.fromShiftId ? Number(dto.fromShiftId) : Number(dto.shiftId),
      toShiftId: dto.toShiftId ? Number(dto.toShiftId) : null,
      productionOrderId: dto.productionOrderId ? Number(dto.productionOrderId) : null,
      handoverDate: dto.handoverDate ? new Date(dto.handoverDate) : new Date(),
      completedUnits: Number(dto.completedUnits || 0),
      completedBundles: Number(dto.completedBundles || 0),
      pendingBundles: Number(dto.pendingBundles || 0),
      qcVerifiedBundles: Number(dto.qcVerifiedBundles || 0),
      defectiveBundles: Number(dto.defectiveBundles || 0),
      activeMachines: Number(dto.activeMachines || 0),
      totalStaffPresent: Number(dto.totalStaffPresent || 0),
      outgoingSupervisor: dto.outgoingSupervisor || 'Supervisor',
      incomingSupervisor: dto.incomingSupervisor || null,
      handoverNotes: dto.handoverNotes || null,
      machineStatusNotes: dto.machineStatusNotes || null,
      status: dto.status || 'COMPLETED'
    });
  }

  async getHandovers(query: any = {}) {
    const where: any = {};
    if (query.shiftId) where.shiftId = Number(query.shiftId);
    if (query.productionOrderId) where.productionOrderId = Number(query.productionOrderId);
    return this.repository.findHandovers(where);
  }

  async getHandoverById(id: number) {
    const ho = await this.repository.findHandoverById(id);
    if (!ho) throw new Error('Shift Handover record not found');
    return ho;
  }
}

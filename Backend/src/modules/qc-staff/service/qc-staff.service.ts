import { QCStaffRepository } from '../repository/qc-staff.repository';
import { CreateQCStaffDTO, UpdateQCStaffDTO, QCStaffFilterDTO } from '../dto/qc-staff.dto';
import { websocketService, WEBSOCKET_EVENTS } from '../../websocket';
import prisma from '../../../config/prisma';

export class QCStaffService {
  private repo = new QCStaffRepository();

  async create(dto: CreateQCStaffDTO) {
    const existingStaff = await this.repo.findByStaffId(dto.staffId);
    if (existingStaff) {
      throw new Error(`QC Staff ID "${dto.staffId}" already exists.`);
    }

    if (dto.nfcCardId && dto.nfcCardId.trim()) {
      const existingNfc = await this.repo.findByNfcCardId(dto.nfcCardId.trim());
      if (existingNfc) {
        throw new Error(`NFC Card ID "${dto.nfcCardId}" is already assigned to ${existingNfc.name} (${existingNfc.staffId}).`);
      }
    }

    const created = await this.repo.create(dto);
    websocketService.publish('qc-staff.updated', created);
    websocketService.publish(WEBSOCKET_EVENTS.DASHBOARD_REFRESH, {});
    return created;
  }

  async getAll(filter: QCStaffFilterDTO) {
    return this.repo.findAll(filter);
  }

  async getAvailable(shiftId?: number) {
    return this.repo.findAvailable(shiftId);
  }

  async getById(id: number) {
    const staff = await this.repo.findById(id);
    if (!staff) {
      throw new Error(`QC Staff with ID ${id} not found.`);
    }
    const [enriched] = await this.repo.enrichWithWorkerAttendance([staff]);
    return enriched || staff;
  }

  async updatePresence(id: number, attendanceStatus: 'PRESENT' | 'ON_LEAVE' | 'ABSENT') {
    const existing = await this.repo.findById(id);
    if (!existing) {
      throw new Error(`QC Staff with ID ${id} not found.`);
    }

    const cleanRemarks = String(existing.remarks || '')
      .replace(/\s*\[ATTENDANCE:(PRESENT|ON_LEAVE|ABSENT)\]/gi, '')
      .trim();
    const nextRemarks = cleanRemarks
      ? `${cleanRemarks} [ATTENDANCE:${attendanceStatus}]`
      : `[ATTENDANCE:${attendanceStatus}]`;

    await prisma.qCStaff.update({
      where: { id },
      data: { remarks: nextRemarks },
    });

    const matchWhere: any[] = [{ employeeCode: existing.staffId }];
    if (existing.nfcCardId) {
      matchWhere.push({ nfcCardId: existing.nfcCardId });
    }
    await prisma.worker.updateMany({
      where: { OR: matchWhere },
      data: {
        attendanceStatus,
        isEligibleProduction: attendanceStatus === 'PRESENT',
      },
    });

    const updated = await this.getById(id);
    websocketService.publish('qc-staff.updated', updated);
    websocketService.publish(WEBSOCKET_EVENTS.WORKER_UPDATED, updated);
    websocketService.publish(WEBSOCKET_EVENTS.ATTENDANCE_UPDATED, updated);
    websocketService.publish(WEBSOCKET_EVENTS.DASHBOARD_REFRESH, {});
    return updated;
  }

  async update(id: number, dto: UpdateQCStaffDTO) {
    const existing = await this.repo.findById(id);
    if (!existing) {
      throw new Error(`QC Staff with ID ${id} not found.`);
    }

    if (dto.nfcCardId && dto.nfcCardId.trim() && dto.nfcCardId.trim() !== existing.nfcCardId) {
      const existingNfc = await this.repo.findByNfcCardId(dto.nfcCardId.trim());
      if (existingNfc && existingNfc.id !== id) {
        throw new Error(`NFC Card ID "${dto.nfcCardId}" is already assigned to ${existingNfc.name} (${existingNfc.staffId}).`);
      }
    }

    const updated = await this.repo.update(id, dto);
    websocketService.publish('qc-staff.updated', updated);
    websocketService.publish(WEBSOCKET_EVENTS.DASHBOARD_REFRESH, {});
    return updated;
  }

  async delete(id: number) {
    const existing = await this.repo.findById(id);
    if (!existing) {
      throw new Error(`QC Staff with ID ${id} not found.`);
    }

    // If staff has allocations or inspection sessions, soft delete (deactivate) instead
    if ((existing.allocations && existing.allocations.length > 0) || (existing.inspectionSessions && existing.inspectionSessions.length > 0)) {
      const deactivated = await this.repo.update(id, { status: 'INACTIVE', remarks: (existing.remarks || '') + ' [Deactivated by Admin]' });
      websocketService.publish('qc-staff.updated', deactivated);
      websocketService.publish(WEBSOCKET_EVENTS.DASHBOARD_REFRESH, {});
      return deactivated;
    }

    const deleted = await this.repo.delete(id);
    websocketService.publish('qc-staff.updated', { id });
    websocketService.publish(WEBSOCKET_EVENTS.DASHBOARD_REFRESH, {});
    return deleted;
  }

  async getStats() {
    return this.repo.getStats();
  }
}

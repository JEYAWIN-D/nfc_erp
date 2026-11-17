import { QCStaffRepository } from '../repository/qc-staff.repository';
import { CreateQCStaffDTO, UpdateQCStaffDTO, QCStaffFilterDTO } from '../dto/qc-staff.dto';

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

    return this.repo.create(dto);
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
    return staff;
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

    return this.repo.update(id, dto);
  }

  async delete(id: number) {
    const existing = await this.repo.findById(id);
    if (!existing) {
      throw new Error(`QC Staff with ID ${id} not found.`);
    }

    // If staff has allocations or inspection sessions, soft delete (deactivate) instead
    if ((existing.allocations && existing.allocations.length > 0) || (existing.inspectionSessions && existing.inspectionSessions.length > 0)) {
      return this.repo.update(id, { status: 'INACTIVE', remarks: (existing.remarks || '') + ' [Deactivated by Admin]' });
    }

    return this.repo.delete(id);
  }

  async getStats() {
    return this.repo.getStats();
  }
}

import prisma from '../../../config/prisma';

export class QCRepository {
  // ─── QC Staff Allocations ───
  async createAllocation(data: any) {
    return prisma.qCStaffAllocation.create({
      data,
      include: {
        qcStaff: true,
        productionOrder: true,
        floor: true,
        room: true,
        shift: true
      }
    });
  }

  async findAllocations(where: any = {}) {
    return prisma.qCStaffAllocation.findMany({
      where,
      include: {
        qcStaff: {
          include: { department: true }
        },
        productionOrder: true,
        floor: true,
        room: true,
        shift: true,
        _count: {
          select: { sessions: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    });
  }

  async findAllocationById(id: number) {
    return prisma.qCStaffAllocation.findUnique({
      where: { id },
      include: {
        qcStaff: { include: { department: true } },
        productionOrder: true,
        floor: true,
        room: true,
        shift: true,
        history: {
          include: { previousWorker: true, newWorker: true },
          orderBy: { createdAt: 'desc' }
        }
      }
    });
  }

  async updateAllocation(id: number, data: any) {
    return prisma.qCStaffAllocation.update({
      where: { id },
      data,
      include: {
        qcStaff: true,
        productionOrder: true,
        floor: true,
        room: true,
        shift: true
      }
    });
  }

  async deleteAllocation(id: number) {
    return prisma.qCStaffAllocation.delete({
      where: { id }
    });
  }

  async createAllocationHistory(data: any) {
    return prisma.qCStaffAllocationHistory.create({
      data,
      include: {
        previousWorker: true,
        newWorker: true
      }
    });
  }

  async findAllocationHistory(productionOrderId: number) {
    return prisma.qCStaffAllocationHistory.findMany({
      where: { productionOrderId },
      include: {
        previousWorker: true,
        newWorker: true,
        allocation: true
      },
      orderBy: { createdAt: 'desc' }
    });
  }

  // ─── QC Inspection Sessions (First & Second Tap) ───
  async findActiveSessionByCard(nfcCardId: string) {
    return prisma.qCInspectionSession.findFirst({
      where: {
        nfcCardId,
        status: 'ACTIVE'
      },
      include: {
        qcStaff: true,
        productionOrder: true,
        bundle: true,
        machine: true,
        productionWorker: true,
        operation: true,
        floor: true,
        room: true,
        defects: {
          include: { category: true, responsiblePerson: true }
        }
      },
      orderBy: { firstTapTime: 'desc' }
    });
  }

  async findActiveSessionByWorker(qcStaffId: number) {
    return prisma.qCInspectionSession.findFirst({
      where: {
        qcStaffId,
        status: 'ACTIVE'
      },
      include: {
        qcStaff: true,
        productionOrder: true,
        bundle: true,
        machine: true,
        productionWorker: true,
        operation: true,
        floor: true,
        room: true,
        defects: {
          include: { category: true, responsiblePerson: true }
        }
      },
      orderBy: { firstTapTime: 'desc' }
    });
  }

  async createSession(data: any) {
    return prisma.qCInspectionSession.create({
      data,
      include: {
        qcStaff: true,
        productionOrder: true,
        bundle: true,
        machine: true,
        productionWorker: true,
        operation: true,
        floor: true,
        room: true
      }
    });
  }

  async findSessionById(id: string) {
    return prisma.qCInspectionSession.findUnique({
      where: { id },
      include: {
        qcStaff: true,
        productionOrder: true,
        bundle: true,
        machine: true,
        productionWorker: true,
        operation: true,
        floor: true,
        room: true,
        defects: {
          include: { category: true, responsiblePerson: true }
        }
      }
    });
  }

  async updateSession(id: string, data: any) {
    return prisma.qCInspectionSession.update({
      where: { id },
      data,
      include: {
        qcStaff: true,
        productionOrder: true,
        bundle: true,
        machine: true,
        productionWorker: true,
        operation: true,
        defects: {
          include: { category: true, responsiblePerson: true }
        }
      }
    });
  }

  async findSessions(where: any = {}, take = 100, skip = 0) {
    return prisma.qCInspectionSession.findMany({
      where,
      take,
      skip,
      include: {
        qcStaff: true,
        productionOrder: true,
        bundle: true,
        machine: true,
        productionWorker: true,
        operation: true,
        floor: true,
        room: true,
        defects: {
          include: { category: true }
        }
      },
      orderBy: { firstTapTime: 'desc' }
    });
  }

  // ─── Defect Categories ───
  async findDefectCategories() {
    return prisma.qCDefectCategory.findMany({
      orderBy: { id: 'asc' }
    });
  }

  async findDefectCategoryById(id: number) {
    return prisma.qCDefectCategory.findUnique({ where: { id } });
  }

  async createDefectCategory(data: any) {
    return prisma.qCDefectCategory.create({ data });
  }

  async updateDefectCategory(id: number, data: any) {
    return prisma.qCDefectCategory.update({ where: { id }, data });
  }

  // ─── Defect Records ───
  async createDefectRecord(data: any) {
    return prisma.qCDefectRecord.create({
      data,
      include: {
        category: true,
        responsiblePerson: true,
        qcInspector: true,
        bundle: true,
        productionOrder: true
      }
    });
  }

  async findDefects(where: any = {}, take = 200, skip = 0) {
    return prisma.qCDefectRecord.findMany({
      where,
      take,
      skip,
      include: {
        category: true,
        responsiblePerson: true,
        qcInspector: true,
        productionWorker: true,
        bundle: true,
        machine: true,
        operation: true,
        productionOrder: true,
        session: true
      },
      orderBy: { createdAt: 'desc' }
    });
  }

  async findDefectById(id: number) {
    return prisma.qCDefectRecord.findUnique({
      where: { id },
      include: {
        category: true,
        responsiblePerson: true,
        qcInspector: true,
        productionWorker: true,
        bundle: true,
        machine: true,
        operation: true,
        productionOrder: true,
        session: true
      }
    });
  }

  async updateDefect(id: number, data: any) {
    return prisma.qCDefectRecord.update({
      where: { id },
      data,
      include: {
        category: true,
        responsiblePerson: true,
        qcInspector: true,
        bundle: true
      }
    });
  }

  // ─── Inspection Rules ───
  async findInspectionRules(where: any = {}) {
    return prisma.qCInspectionRule.findMany({
      where,
      include: { operation: true, productionOrder: true },
      orderBy: { id: 'asc' }
    });
  }

  async createInspectionRule(data: any) {
    return prisma.qCInspectionRule.create({ data });
  }

  async updateInspectionRule(id: number, data: any) {
    return prisma.qCInspectionRule.update({ where: { id }, data });
  }

  // ─── Device Mappings ───
  async findDeviceMappings() {
    return prisma.qCDeviceMapping.findMany({
      include: { terminal: { include: { machine: true } } },
      orderBy: { id: 'asc' }
    });
  }

  async findDeviceMappingByCode(deviceCode: string) {
    return prisma.qCDeviceMapping.findUnique({
      where: { deviceCode },
      include: { terminal: { include: { machine: true } } }
    });
  }
}

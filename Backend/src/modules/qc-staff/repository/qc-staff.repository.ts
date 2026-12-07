import prisma from '../../../config/prisma';
import { CreateQCStaffDTO, UpdateQCStaffDTO, QCStaffFilterDTO } from '../dto/qc-staff.dto';

export class QCStaffRepository {
  async create(data: CreateQCStaffDTO) {
    return prisma.qCStaff.create({
      data: {
        staffId: data.staffId,
        name: data.name,
        phone: data.phone || null,
        email: data.email || null,
        designation: data.designation || 'QC Inspector',
        factoryName: data.factoryName || 'Main Factory',
        unitName: data.unitName || 'Unit 1',
        hallName: data.hallName || null,
        floorId: data.floorId ? Number(data.floorId) : null,
        assignedShiftId: data.assignedShiftId ? Number(data.assignedShiftId) : null,
        nfcCardId: data.nfcCardId && data.nfcCardId.trim() ? data.nfcCardId.trim() : null,
        employmentStatus: data.employmentStatus || 'PERMANENT',
        joiningDate: data.joiningDate ? new Date(data.joiningDate) : new Date(),
        status: data.status || 'ACTIVE',
        remarks: data.remarks || null,
      },
      include: {
        assignedShift: true,
        floor: true,
        _count: {
          select: {
            allocations: { where: { status: 'ACTIVE' } },
            inspectionSessions: true,
            defectsDetected: true,
          },
        },
      },
    });
  }

  async findAll(filter: QCStaffFilterDTO) {
    const where: any = {};

    if (filter.status) {
      where.status = filter.status;
    }

    if (filter.unitName) {
      where.unitName = filter.unitName;
    }

    if (filter.assignedShiftId) {
      where.assignedShiftId = Number(filter.assignedShiftId);
    }

    if (filter.floorId) {
      where.floorId = Number(filter.floorId);
    }

    if (filter.designation) {
      where.designation = filter.designation;
    }

    if (filter.search) {
      const q = filter.search.trim();
      where.OR = [
        { staffId: { contains: q, mode: 'insensitive' } },
        { name: { contains: q, mode: 'insensitive' } },
        { designation: { contains: q, mode: 'insensitive' } },
        { nfcCardId: { contains: q, mode: 'insensitive' } },
        { phone: { contains: q, mode: 'insensitive' } },
      ];
    }

    const staffList = await prisma.qCStaff.findMany({
      where,
      include: {
        assignedShift: true,
        floor: true,
        allocations: {
          where: { status: 'ACTIVE' },
          include: {
            productionOrder: true,
            shift: true,
          },
        },
        _count: {
          select: {
            allocations: { where: { status: 'ACTIVE' } },
            inspectionSessions: true,
            defectsDetected: true,
          },
        },
      },
      orderBy: { staffId: 'asc' },
    });

    return this.enrichWithWorkerAttendance(staffList);
  }

  public async enrichWithWorkerAttendance(staffList: any[]) {
    if (!staffList || staffList.length === 0) return staffList;

    const nfcCardIds = staffList
      .map((s) => s.nfcCardId)
      .filter((id): id is string => Boolean(id));
    const staffIds = staffList
      .map((s) => s.staffId)
      .filter((id): id is string => Boolean(id));

    const workers = await prisma.worker.findMany({
      where: {
        OR: [
          { nfcCardId: { in: nfcCardIds } },
          { employeeCode: { in: staffIds } },
        ],
      },
      select: {
        id: true,
        employeeCode: true,
        nfcCardId: true,
        firstName: true,
        lastName: true,
        status: true,
        attendanceStatus: true,
        isEligibleProduction: true,
        phone: true,
        email: true,
      },
    });

    const workerMap = new Map<string, any>();
    for (const w of workers) {
      if (w.nfcCardId) workerMap.set(w.nfcCardId.toLowerCase(), w);
      if (w.employeeCode) workerMap.set(w.employeeCode.toLowerCase(), w);
    }

    return staffList.map((s) => {
      const match =
        (s.nfcCardId && workerMap.get(s.nfcCardId.toLowerCase())) ||
        (s.staffId && workerMap.get(s.staffId.toLowerCase()));

      const remarksStr = String(s.remarks || '');
      const remarksAttMatch = remarksStr.match(/\[ATTENDANCE:(PRESENT|ON_LEAVE|ABSENT)\]/i);
      const remarksAtt = remarksAttMatch ? remarksAttMatch[1].toUpperCase() : null;

      let resolvedAttendance = 'PRESENT';
      if (s.status !== 'ACTIVE') {
        resolvedAttendance = 'INACTIVE';
      } else if (match) {
        if (match.status !== 'ACTIVE') {
          resolvedAttendance = 'INACTIVE';
        } else if (match.attendanceStatus && match.attendanceStatus.toUpperCase() !== 'PRESENT') {
          resolvedAttendance = match.attendanceStatus.toUpperCase();
        } else if (match.isEligibleProduction === false) {
          resolvedAttendance = 'ABSENT';
        } else {
          resolvedAttendance = 'PRESENT';
        }
      } else if (remarksAtt) {
        resolvedAttendance = remarksAtt;
      }

      const isEligible =
        s.status === 'ACTIVE' &&
        resolvedAttendance === 'PRESENT' &&
        (match ? match.isEligibleProduction !== false : true);

      return {
        ...s,
        attendanceStatus: resolvedAttendance,
        isEligibleProduction: isEligible,
        phone: s.phone || match?.phone || null,
        email: s.email || match?.email || null,
      };
    });
  }

  async findAvailable(shiftId?: number) {
    // QC Staff who are ACTIVE and currently have 0 ACTIVE allocations
    const where: any = {
      status: 'ACTIVE',
    };

    if (shiftId) {
      where.OR = [
        { assignedShiftId: Number(shiftId) },
        { assignedShiftId: null },
      ];
    }

    const staffList = await prisma.qCStaff.findMany({
      where,
      include: {
        assignedShift: true,
        floor: true,
        allocations: {
          where: { status: 'ACTIVE' },
          include: {
            productionOrder: true,
          },
        },
      },
      orderBy: { staffId: 'asc' },
    });

    return this.enrichWithWorkerAttendance(staffList);
  }

  async findById(id: number) {
    return prisma.qCStaff.findUnique({
      where: { id },
      include: {
        assignedShift: true,
        floor: true,
        allocations: {
          include: {
            productionOrder: true,
            shift: true,
            floor: true,
            room: true,
          },
          orderBy: { createdAt: 'desc' },
        },
        inspectionSessions: {
          take: 15,
          orderBy: { firstTapTime: 'desc' },
          include: {
            productionOrder: true,
            bundle: true,
            operation: true,
          },
        },
        defectsDetected: {
          take: 15,
          orderBy: { createdAt: 'desc' },
        },
      },
    });
  }

  async findByStaffId(staffId: string) {
    return prisma.qCStaff.findUnique({
      where: { staffId },
    });
  }

  async findByNfcCardId(nfcCardId: string) {
    return prisma.qCStaff.findUnique({
      where: { nfcCardId },
    });
  }

  async update(id: number, data: UpdateQCStaffDTO) {
    const updatePayload: any = { ...data };
    if (data.floorId !== undefined) {
      updatePayload.floorId = data.floorId ? Number(data.floorId) : null;
    }
    if (data.assignedShiftId !== undefined) {
      updatePayload.assignedShiftId = data.assignedShiftId ? Number(data.assignedShiftId) : null;
    }
    if (data.nfcCardId !== undefined) {
      updatePayload.nfcCardId = data.nfcCardId && data.nfcCardId.trim() ? data.nfcCardId.trim() : null;
    }
    if (data.joiningDate) {
      updatePayload.joiningDate = new Date(data.joiningDate);
    }

    return prisma.qCStaff.update({
      where: { id },
      data: updatePayload,
      include: {
        assignedShift: true,
        floor: true,
      },
    });
  }

  async delete(id: number) {
    return prisma.qCStaff.delete({
      where: { id },
    });
  }

  async getStats() {
    const totalStaff = await prisma.qCStaff.count();
    const activeStaff = await prisma.qCStaff.count({ where: { status: 'ACTIVE' } });
    const inactiveStaff = await prisma.qCStaff.count({ where: { status: 'INACTIVE' } });
    
    // Count distinct QC Staff with active allocations
    const activeAllocations = await prisma.qCStaffAllocation.findMany({
      where: { status: 'ACTIVE' },
      select: { qcStaffId: true },
      distinct: ['qcStaffId'],
    });
    const allocatedCount = activeAllocations.length;
    const availableCount = Math.max(0, activeStaff - allocatedCount);

    return {
      totalStaff,
      activeStaff,
      inactiveStaff,
      allocatedCount,
      availableCount,
    };
  }
}

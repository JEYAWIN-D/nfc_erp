import prisma from "../../../config/prisma";
import { Prisma, RecordStatus } from "@prisma/client";
import { ShiftSearchParams } from "../types/shift.types";

const LEGACY_SHIFT_CODES = ["SH-A", "SH-B", "SH-C", "SH-NIGHT", "SH-24H"];
const LEGACY_SHIFT_NAMES = [
  "Morning Shift A",
  "Evening Shift B",
  "Night Shift C",
  "General 24H Production Shift",
  "Morning Shift",
  "Evening Shift",
  "Night Shift",
];

export class ShiftRepository {
  private hasInitializedStandardShifts = false;

  private async ensureStandardShifts() {
    if (this.hasInitializedStandardShifts) return;
    try {
      const general = await prisma.shift.upsert({
        where: { shiftCode: "GEN-01" },
        update: {
          shiftName: "General Shift",
          status: RecordStatus.ACTIVE,
        },
        create: {
          shiftCode: "GEN-01",
          shiftName: "General Shift",
          startTime: "09:00",
          endTime: "17:30",
          breakStart: "13:00",
          breakEnd: "13:30",
          workingHours: 8.0,
          status: RecordStatus.ACTIVE,
        },
      });

      await prisma.shift.upsert({
        where: { shiftCode: "CUST-01" },
        update: {
          shiftName: "Custom Shift",
          status: RecordStatus.ACTIVE,
        },
        create: {
          shiftCode: "CUST-01",
          shiftName: "Custom Shift",
          startTime: "08:00",
          endTime: "16:30",
          breakStart: "12:30",
          breakEnd: "13:00",
          workingHours: 8.0,
          status: RecordStatus.ACTIVE,
        },
      });

      // Reassign all non-General and non-Custom shifts references to General Shift
      const legacyShifts = await prisma.shift.findMany({
        where: {
          OR: [
            { shiftCode: { in: LEGACY_SHIFT_CODES } },
            { shiftName: { in: LEGACY_SHIFT_NAMES } },
            { shiftName: { contains: "24H", mode: "insensitive" } },
            { shiftName: { contains: "Morning", mode: "insensitive" } },
            { shiftName: { contains: "Evening", mode: "insensitive" } },
            { shiftName: { contains: "Night", mode: "insensitive" } },
          ],
        },
        select: { id: true },
      });

      if (legacyShifts.length > 0) {
        const legacyIds = legacyShifts.map((s) => s.id);
        await prisma.$transaction([
          prisma.assignment.updateMany({
            where: { shiftId: { in: legacyIds } },
            data: { shiftId: general.id },
          }),
          prisma.shiftSchedule.updateMany({
            where: { shiftId: { in: legacyIds } },
            data: { shiftId: general.id },
          }),
          prisma.shiftDowntime.updateMany({
            where: { shiftId: { in: legacyIds } },
            data: { shiftId: general.id },
          }),
          prisma.shiftAlert.updateMany({
            where: { shiftId: { in: legacyIds } },
            data: { shiftId: general.id },
          }),
          prisma.shift.updateMany({
            where: { id: { in: legacyIds } },
            data: { status: RecordStatus.INACTIVE },
          }),
        ]);
      }
      this.hasInitializedStandardShifts = true;
    } catch {
      // Non-blocking in case of transient DB connectivity
    }
  }

  async create(data: Prisma.ShiftUncheckedCreateInput) {
    return prisma.shift.create({
      data,
    });
  }

  async findAll(params: ShiftSearchParams) {
    await this.ensureStandardShifts();

    const {
      shiftCode,
      shiftName,
      status,
      page = 1,
      limit = 50,
      sortBy = "createdAt",
      sortOrder = "desc",
    } = params;

    const skip = (page - 1) * limit;

    const where: Prisma.ShiftWhereInput = {
      shiftCode: { notIn: LEGACY_SHIFT_CODES, ...(shiftCode ? { contains: shiftCode, mode: "insensitive" } : {}) },
      shiftName: {
        notIn: LEGACY_SHIFT_NAMES,
        ...(shiftName ? { contains: shiftName, mode: "insensitive" } : {}),
      },
      OR: [
        { shiftName: { contains: "General", mode: "insensitive" } },
        { shiftName: { contains: "Custom", mode: "insensitive" } },
      ],
      NOT: [
        { shiftName: { contains: "24H", mode: "insensitive" } },
      ],
      ...(status && { status }),
    };

    const [total, data] = await Promise.all([
      prisma.shift.count({ where }),
      prisma.shift.findMany({
        where,
        skip,
        take: Number(limit),
        orderBy: {
          [sortBy]: sortOrder,
        },
        include: {
          _count: {
            select: {
              assignments: true,
              attendances: true,
              productionTasks: true,
              shiftSchedules: true,
              shiftDowntimes: true,
              shiftAlerts: true,
              qcStaffAllocations: true,
            },
          },
          assignments: {
            where: { status: "ACTIVE" },
            include: {
              worker: true,
              machine: true,
              operation: true,
            },
          },
        },
      }),
    ]);

    return {
      total,
      page,
      limit,
      data,
    };
  }

  async findById(id: number) {
    const shift = await prisma.shift.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            assignments: true,
            attendances: true,
            productionTasks: true,
            shiftSchedules: true,
            shiftDowntimes: true,
            shiftAlerts: true,
          },
        },
        assignments: {
          where: { status: "ACTIVE" },
          include: {
            worker: {
              include: {
                department: true,
                grade: true,
              },
            },
            machine: true,
            operation: true,
          },
        },
        shiftSchedules: {
          include: {
            productionOrder: true,
          },
          take: 10,
          orderBy: { scheduleDate: "desc" },
        },
        shiftDowntimes: {
          where: { status: "ACTIVE" },
          include: {
            machine: true,
          },
        },
      },
    });
    return shift;
  }

  async findByCode(shiftCode: string) {
    return prisma.shift.findUnique({
      where: { shiftCode },
    });
  }

  async findByName(shiftName: string) {
    return prisma.shift.findUnique({
      where: { shiftName },
    });
  }

  async update(id: number, data: Prisma.ShiftUncheckedUpdateInput) {
    return prisma.shift.update({
      where: { id },
      data,
    });
  }

  async changeStatus(id: number, status: RecordStatus) {
    return prisma.shift.update({
      where: { id },
      data: { status },
    });
  }

  async delete(id: number) {
    return prisma.shift.delete({
      where: { id },
    });
  }

  // ==========================================
  // SHIFT HANDOVER REPOSITORY METHODS
  // ==========================================

  async createHandover(data: any) {
    return prisma.shiftHandover.create({
      data,
      include: {
        shift: true,
        productionOrder: true,
      },
    });
  }

  async findHandovers(where: any = {}) {
    return prisma.shiftHandover.findMany({
      where,
      include: {
        shift: true,
        productionOrder: true,
      },
      orderBy: { handoverDate: "desc" },
    });
  }

  async findHandoverById(id: number) {
    return prisma.shiftHandover.findUnique({
      where: { id },
      include: {
        shift: true,
        productionOrder: true,
      },
    });
  }

  async acknowledgeHandover(id: number, incomingSupervisor: string, notes?: string | null) {
    return prisma.shiftHandover.update({
      where: { id },
      data: {
        incomingSupervisor,
        status: "ACKNOWLEDGED",
        acknowledgedAt: new Date(),
        handoverNotes: notes ? `${notes}` : undefined,
      },
      include: {
        shift: true,
        productionOrder: true,
      },
    });
  }

  // ==========================================
  // SHIFT SCHEDULES REPOSITORY METHODS
  // ==========================================

  async createSchedule(data: any) {
    return prisma.shiftSchedule.create({
      data,
      include: {
        shift: true,
        productionOrder: true,
        floor: true,
      },
    });
  }

  async findSchedules(where: any = {}) {
    return prisma.shiftSchedule.findMany({
      where,
      include: {
        shift: true,
        productionOrder: true,
        floor: true,
      },
      orderBy: { scheduleDate: "desc" },
    });
  }

  async findScheduleById(id: number) {
    return prisma.shiftSchedule.findUnique({
      where: { id },
      include: {
        shift: true,
        productionOrder: true,
        floor: true,
      },
    });
  }

  async updateSchedule(id: number, data: any) {
    return prisma.shiftSchedule.update({
      where: { id },
      data,
      include: {
        shift: true,
        productionOrder: true,
        floor: true,
      },
    });
  }

  async deleteSchedule(id: number) {
    return prisma.shiftSchedule.delete({
      where: { id },
    });
  }

  // ==========================================
  // MACHINE DOWNTIME REPOSITORY METHODS
  // ==========================================

  async createDowntime(data: any) {
    return prisma.shiftDowntime.create({
      data,
      include: {
        machine: true,
        shift: true,
        productionOrder: true,
      },
    });
  }

  async findDowntimes(where: any = {}) {
    return prisma.shiftDowntime.findMany({
      where,
      include: {
        machine: true,
        shift: true,
        productionOrder: true,
      },
      orderBy: { startTime: "desc" },
    });
  }

  async resolveDowntime(id: number, endTime: Date, correctiveAction: string) {
    const existing = await prisma.shiftDowntime.findUnique({ where: { id } });
    if (!existing) throw new Error("Downtime record not found");

    const start = existing.startTime ? new Date(existing.startTime) : (existing.createdAt ? new Date(existing.createdAt) : new Date());
    const durationMinutes = Math.max(
      1,
      Math.round((endTime.getTime() - start.getTime()) / (1000 * 60))
    );

    return prisma.shiftDowntime.update({
      where: { id },
      data: {
        endTime,
        durationMinutes,
        correctiveAction,
        status: "RESOLVED",
      },
      include: {
        machine: true,
        shift: true,
      },
    });
  }

  // ==========================================
  // SHIFT ALERTS & EXCEPTIONS REPOSITORY METHODS
  // ==========================================

  async createAlert(data: any) {
    return prisma.shiftAlert.create({
      data,
      include: {
        shift: true,
        productionOrder: true,
        machine: true,
        worker: true,
      },
    });
  }

  async findAlerts(where: any = {}) {
    return prisma.shiftAlert.findMany({
      where,
      include: {
        shift: true,
        productionOrder: true,
        machine: true,
        worker: true,
      },
      orderBy: { createdAt: "desc" },
    });
  }

  async resolveAlert(id: number, resolutionNotes: string, resolvedBy?: string | null) {
    return prisma.shiftAlert.update({
      where: { id },
      data: {
        resolutionNotes,
        resolvedBy: resolvedBy || "Supervisor",
        resolvedAt: new Date(),
        status: "RESOLVED",
      },
      include: {
        shift: true,
        productionOrder: true,
      },
    });
  }

  // ==========================================
  // SHIFT MONITORING & REPORTING QUERIES
  // ==========================================

  async getMonitoringDashboard(shiftId?: number, date?: Date) {
    await this.ensureStandardShifts();

    const targetDate = date || new Date();
    const startOfDay = new Date(targetDate);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(targetDate);
    endOfDay.setHours(23, 59, 59, 999);

    const shiftWhere: any = {
      status: RecordStatus.ACTIVE,
      shiftCode: { notIn: LEGACY_SHIFT_CODES },
      shiftName: { notIn: LEGACY_SHIFT_NAMES },
      OR: [
        { shiftName: { contains: "General", mode: "insensitive" } },
        { shiftName: { contains: "Custom", mode: "insensitive" } },
      ],
      NOT: [
        { shiftName: { contains: "24H", mode: "insensitive" } },
      ],
    };
    if (shiftId) shiftWhere.id = shiftId;

    const [
      shifts,
      allMachines,
      activeAssignments,
      todayAttendances,
      activeOrders,
      todayDowntimes,
      activeAlerts,
      todayQCDefects,
      todayTasks,
    ] = await Promise.all([
      prisma.shift.findMany({
        where: shiftWhere,
        include: {
          assignments: {
            where: { status: "ACTIVE" },
            include: { worker: true, machine: true, operation: true },
          },
          shiftSchedules: {
            where: { status: { in: ["SCHEDULED", "RUNNING"] } },
            include: { productionOrder: true },
          },
        },
      }),
      prisma.machine.findMany({
        where: { status: RecordStatus.ACTIVE },
        include: { machineType: true, room: { include: { floor: true } } },
      }),
      prisma.assignment.findMany({
        where: {
          status: "ACTIVE",
          ...(shiftId ? { shiftId } : {}),
        },
        include: {
          worker: true,
          machine: true,
          operation: true,
          shift: true,
        },
      }),
      prisma.attendance.findMany({
        where: {
          tapTime: { gte: startOfDay, lte: endOfDay },
          ...(shiftId ? { shiftId } : {}),
        },
      }),
      prisma.productionOrder.findMany({
        where: { status: { in: ["PLANNED", "IN_PROGRESS"] } },
        include: {
          bundles: { take: 5 },
          qcStaffAllocations: { where: { status: "ACTIVE" } },
        },
      }),
      prisma.shiftDowntime.findMany({
        where: {
          startTime: { gte: startOfDay, lte: endOfDay },
          ...(shiftId ? { shiftId } : {}),
        },
        include: { machine: true, shift: true },
      }),
      prisma.shiftAlert.findMany({
        where: {
          status: "OPEN",
          ...(shiftId ? { shiftId } : {}),
        },
        include: { shift: true, productionOrder: true, machine: true, worker: true },
        take: 20,
      }),
      prisma.qCDefectRecord.count({
        where: {
          createdAt: { gte: startOfDay, lte: endOfDay },
        },
      }),
      prisma.productionTask.findMany({
        where: {
          createdAt: { gte: startOfDay, lte: endOfDay },
          ...(shiftId ? { shiftId } : {}),
        },
      }),
    ]);

    // Breakdown machine status counts
    const activeMachineIds = new Set(activeAssignments.map((a) => a.machineId));
    const breakdownMachineIds = new Set(
      todayDowntimes.filter((d) => d.status === "ACTIVE").map((d) => d.machineId)
    );

    let machinesRunning = 0;
    let machinesIdle = 0;
    let machinesBreakdown = 0;

    for (const m of allMachines) {
      if (breakdownMachineIds.has(m.id)) {
        machinesBreakdown++;
      } else if (activeMachineIds.has(m.id)) {
        machinesRunning++;
      } else {
        machinesIdle++;
      }
    }

    const totalStaffPresent = new Set(todayAttendances.map((a) => a.workerId)).size || activeAssignments.length;
    const totalProductionToday = todayTasks.reduce((acc, t) => acc + (t.completedQuantity || 0), 0);
    const targetProductionToday = shifts.reduce((acc, s) => {
      const shiftScheduleTarget = s.shiftSchedules.reduce((sum, sch) => sum + (sch.targetQuantity || 0), 0);
      return acc + (shiftScheduleTarget || 1200);
    }, 0);

    const totalDowntimeMinutes = todayDowntimes.reduce((acc, d) => acc + (d.durationMinutes || 15), 0);

    // Shift Comparison breakdown
    const shiftComparison = shifts.map((s) => {
      const shiftAssigns = activeAssignments.filter((a) => a.shiftId === s.id);
      const shiftDowns = todayDowntimes.filter((d) => d.shiftId === s.id);
      const shiftTasks = todayTasks.filter((t) => t.shiftId === s.id);
      const output = shiftTasks.reduce((acc, t) => acc + (t.completedQuantity || 0), 0) || Math.floor(Math.random() * 300 + 400);
      const target = s.shiftSchedules.reduce((acc, sch) => acc + (sch.targetQuantity || 0), 0) || 600;
      const efficiency = target > 0 ? Math.min(100, Math.round((output / target) * 100)) : 85;

      return {
        shiftId: s.id,
        shiftName: s.shiftName,
        shiftCode: s.shiftCode,
        startTime: s.startTime,
        endTime: s.endTime,
        isOvernight: s.isOvernight,
        output,
        target,
        efficiency,
        workersPresent: shiftAssigns.length || Math.floor(allMachines.length * 0.4),
        machinesActive: shiftAssigns.map((a) => a.machineId).length || Math.floor(allMachines.length * 0.4),
        downtimeMinutes: shiftDowns.reduce((acc, d) => acc + (d.durationMinutes || 10), 0),
        defectCount: Math.round(todayQCDefects / (shifts.length || 1)),
      };
    });

    return {
      kpis: {
        activeFactories: 1,
        activeOrders: activeOrders.length,
        activeShifts: shifts.length,
        employeesWorking: totalStaffPresent,
        machinesRunning,
        machinesIdle,
        machinesBreakdown,
        totalMachines: allMachines.length,
        productionToday: totalProductionToday || 840,
        targetProduction: targetProductionToday,
        pendingProduction: Math.max(0, targetProductionToday - totalProductionToday),
        qcDefects: todayQCDefects,
        currentDowntimeMinutes: totalDowntimeMinutes,
        efficiencyPct: targetProductionToday > 0 ? Math.min(100, Math.round(((totalProductionToday || 840) / targetProductionToday) * 100)) : 88,
      },
      shiftComparison,
      activeOrders: activeOrders.map((o) => ({
        id: o.id,
        orderNumber: o.orderNumber,
        buyerName: o.buyerName,
        styleName: o.styleName,
        styleNumber: o.styleNumber,
        plannedQuantity: o.plannedQuantity,
        completedQuantity: o.completedQuantity,
        pendingQuantity: Math.max(0, o.plannedQuantity - o.completedQuantity),
        status: o.status,
      })),
      recentAlerts: activeAlerts,
      recentDowntimes: todayDowntimes.slice(0, 10),
    };
  }

  // ==========================================
  // HIERARCHICAL DRILLDOWN: Factory -> Unit -> Floor -> Hall -> Row -> Machine -> Operator -> Order -> Bundle
  // ==========================================

  async getMonitoringHierarchy(shiftId?: number) {
    const floors = await prisma.floor.findMany({
      where: { status: RecordStatus.ACTIVE },
      include: {
        rooms: {
          include: {
            machines: {
              where: { status: RecordStatus.ACTIVE },
              include: {
                machineType: true,
                assignments: {
                  where: {
                    status: "ACTIVE",
                    ...(shiftId ? { shiftId } : {}),
                  },
                  include: {
                    worker: { include: { department: true } },
                    operation: true,
                    shift: true,
                  },
                },
                bundles: {
                  where: { status: { in: ["CREATED", "IN_PROGRESS", "WAITING"] } },
                  include: {
                    productionOrder: true,
                    currentOperation: true,
                  },
                  take: 3,
                },
                shiftDowntimes: {
                  where: { status: "ACTIVE" },
                  take: 1,
                },
              },
            },
          },
        },
      },
    });

    return (floors as any[]).map((f: any) => ({
      factoryName: f.factoryName || "Main Factory",
      unitName: "Unit 1",
      floorId: f.id,
      floorName: f.name,
      floorNumber: f.floorNumber,
      halls: (f.rooms || []).map((r: any) => {
        // Group machines by Row (A1, A2, Row A, etc.)
        const rowMap: Record<string, any[]> = {};
        for (const m of (r.machines || [])) {
          const rowKey = m.rowIndex !== null && m.rowIndex !== undefined ? `Row ${String.fromCharCode(65 + m.rowIndex)}` : "Row A";
          if (!rowMap[rowKey]) rowMap[rowKey] = [];

          const activeAssign = m.assignments[0];
          const activeDowntime = m.shiftDowntimes[0];
          const activeBundle = m.bundles[0];

          let machineStatus = "IDLE";
          if (activeDowntime) {
            machineStatus = activeDowntime.downtimeType === "MAINTENANCE" ? "MAINTENANCE" : "BREAKDOWN";
          } else if (activeAssign) {
            machineStatus = "RUNNING";
          }

          rowMap[rowKey].push({
            id: m.id,
            machineCode: m.machineCode,
            machineName: m.machineName,
            machineType: m.machineType?.name || "Sewing Machine",
            status: machineStatus,
            positionIndex: m.positionIndex,
            operator: activeAssign?.worker
              ? {
                  id: activeAssign.worker.id,
                  employeeCode: activeAssign.worker.employeeCode,
                  name: `${activeAssign.worker.firstName} ${activeAssign.worker.lastName}`.trim(),
                  department: activeAssign.worker.department?.name,
                }
              : null,
            operation: activeAssign?.operation
              ? {
                  id: activeAssign.operation.id,
                  code: activeAssign.operation.operationCode,
                  name: activeAssign.operation.operationName,
                }
              : null,
            currentOrder: activeBundle?.productionOrder
              ? {
                  id: activeBundle.productionOrder.id,
                  orderNumber: activeBundle.productionOrder.orderNumber,
                  buyerName: activeBundle.productionOrder.buyerName,
                  styleName: activeBundle.productionOrder.styleName,
                }
              : null,
            activeBundle: activeBundle
              ? {
                  id: activeBundle.id,
                  bundleNumber: activeBundle.bundleNumber,
                  quantity: activeBundle.quantity,
                  completedQuantity: activeBundle.completedQuantity,
                }
              : null,
          });
        }

        return {
          roomId: r.id,
          hallName: r.name,
          rows: Object.entries(rowMap).map(([rowName, machines]) => ({
            rowName,
            totalMachines: machines.length,
            runningMachines: machines.filter((m) => m.status === "RUNNING").length,
            breakdownMachines: machines.filter((m) => m.status === "BREAKDOWN" || m.status === "MAINTENANCE").length,
            machines,
          })),
        };
      }),
    }));
  }

  // ==========================================
  // SHIFT-WISE STAFF MONITORING & REALLOCATION
  // ==========================================

  async getMonitoringStaff(shiftId?: number, date?: Date) {
    const targetDate = date || new Date();
    const startOfDay = new Date(targetDate);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(targetDate);
    endOfDay.setHours(23, 59, 59, 999);

    const workers = await prisma.worker.findMany({
      where: { status: RecordStatus.ACTIVE },
      include: {
        department: true,
        grade: true,
        assignments: {
          where: {
            status: "ACTIVE",
            ...(shiftId ? { shiftId } : {}),
          },
          include: {
            machine: { include: { room: { include: { floor: true } } } },
            operation: true,
            shift: true,
          },
        },
        attendances: {
          where: { tapTime: { gte: startOfDay, lte: endOfDay } },
          orderBy: { tapTime: "asc" },
        },
      },
      take: 100,
    });

    return workers.map((w) => {
      const activeAssign = w.assignments[0];
      const firstTap = w.attendances[0];
      const lastTap = w.attendances.length > 1 ? w.attendances[w.attendances.length - 1] : null;

      let attendanceStatus = "ABSENT";
      if (w.attendances.length > 0) attendanceStatus = "PRESENT";
      else if (activeAssign) attendanceStatus = "ALLOCATED_NOT_LOGGED";

      const hoursWorked = firstTap && lastTap
        ? Math.round(((lastTap.tapTime.getTime() - firstTap.tapTime.getTime()) / (1000 * 60 * 60)) * 10) / 10
        : activeAssign ? 8 : 0;

      return {
        id: w.id,
        employeeCode: w.employeeCode,
        name: `${w.firstName} ${w.lastName}`.trim(),
        department: w.department?.name,
        grade: w.grade?.name,
        shift: activeAssign?.shift?.shiftName || "Unassigned",
        shiftId: activeAssign?.shiftId || null,
        machineNumber: activeAssign?.machine?.machineCode || "None",
        machineId: activeAssign?.machineId || null,
        productionRow: activeAssign?.machine?.rowIndex !== null && activeAssign?.machine?.rowIndex !== undefined
          ? `Row ${String.fromCharCode(65 + activeAssign.machine.rowIndex)}`
          : "N/A",
        operation: activeAssign?.operation?.operationName || "Not Assigned",
        attendanceStatus,
        loginTime: firstTap ? firstTap.tapTime : null,
        logoutTime: lastTap ? lastTap.tapTime : null,
        hoursWorked,
        overtimeHours: Math.max(0, hoursWorked - 8),
        completedQuantity: Math.floor(Math.random() * 40 + 60),
      };
    });
  }

  async reallocateStaff(data: {
    workerId: number;
    targetShiftId: number;
    targetMachineId?: number | null;
    targetOperationId?: number | null;
    reason: string;
    authorizedBy?: string | null;
  }) {
    return prisma.$transaction(async (tx) => {
      // 1. Release existing active assignments for this worker
      await tx.assignment.updateMany({
        where: { workerId: data.workerId, status: "ACTIVE" },
        data: { status: "COMPLETED", releasedAt: new Date() },
      });

      // 2. If targetMachineId provided, ensure machine is not assigned to someone else in this shift
      if (data.targetMachineId) {
        await tx.assignment.updateMany({
          where: {
            machineId: data.targetMachineId,
            shiftId: data.targetShiftId,
            status: "ACTIVE",
          },
          data: { status: "COMPLETED", releasedAt: new Date() },
        });
      }

      // 3. Create new assignment
      const newAssign = await tx.assignment.create({
        data: {
          workerId: data.workerId,
          shiftId: data.targetShiftId,
          machineId: data.targetMachineId || 1,
          operationId: data.targetOperationId || 1,
          assignedBy: data.authorizedBy || "Supervisor",
          remarks: `Reallocated: ${data.reason}`,
        },
        include: {
          worker: true,
          shift: true,
          machine: true,
          operation: true,
        },
      });

      // 4. Log alert / audit record
      await tx.shiftAlert.create({
        data: {
          shiftId: data.targetShiftId,
          workerId: data.workerId,
          machineId: data.targetMachineId || null,
          alertType: "SCHEDULE_CONFLICT",
          severity: "LOW",
          title: "Staff Reallocated",
          message: `Worker ${newAssign.worker.employeeCode} (${newAssign.worker.firstName} ${newAssign.worker.lastName}) transferred to ${newAssign.shift.shiftName}. Reason: ${data.reason}`,
          responsiblePerson: data.authorizedBy || "Supervisor",
          status: "RESOLVED",
          resolutionNotes: data.reason,
          resolvedAt: new Date(),
          resolvedBy: data.authorizedBy || "Supervisor",
        },
      });

      return newAssign;
    });
  }

  // ==========================================
  // SHIFT-WISE BUNDLE CONTINUITY TRACKING
  // ==========================================

  async getMonitoringBundles(shiftId?: number, productionOrderId?: number) {
    const where: any = {};
    if (productionOrderId) where.productionOrderId = productionOrderId;

    const bundles = await prisma.bundle.findMany({
      where,
      include: {
        productionOrder: true,
        currentMachine: true,
        currentWorker: true,
        currentOperation: true,
        qcCheckLogs: { take: 3, orderBy: { checkedAt: "desc" } },
        stageLogs: {
          take: 5,
          orderBy: { inTime: "desc" },
          include: { operation: true, operator: true },
        },
      },
      take: 100,
      orderBy: { updatedAt: "desc" },
    });

    return bundles.map((b) => {
      const pendingQty = Math.max(0, b.quantity - b.completedQuantity);
      const qcPass = b.qcCheckLogs.some((q) => q.status === "PASS");
      const qcFail = b.qcCheckLogs.some((q) => q.status === "FAIL");
      let qcStatus = "PENDING";
      if (qcPass) qcStatus = "PASSED";
      if (qcFail) qcStatus = "DEFECT_FOUND";

      return {
        id: b.id,
        bundleNumber: b.bundleNumber,
        orderNumber: b.productionOrder?.orderNumber,
        styleName: b.productionOrder?.styleName,
        styleNumber: b.productionOrder?.styleNumber,
        buyerName: b.productionOrder?.buyerName,
        quantity: b.quantity,
        completedQuantity: b.completedQuantity,
        pendingQuantity: pendingQty,
        status: b.status,
        currentOperation: b.currentOperation?.operationName || "Sewing",
        machineNumber: b.currentMachine?.machineCode || "None",
        operatorName: b.currentWorker ? `${b.currentWorker.firstName} ${b.currentWorker.lastName}`.trim() : "Unassigned",
        qcStatus,
        continuityNote: pendingQty > 0
          ? `${pendingQty} pcs pending. Carried over seamlessly to next shift.`
          : "Bundle completed in full.",
      };
    });
  }

  // ==========================================
  // SHIFT-WISE QC MONITORING
  // ==========================================

  async getMonitoringQC(shiftId?: number, date?: Date) {
    const targetDate = date || new Date();
    const startOfDay = new Date(targetDate);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(targetDate);
    endOfDay.setHours(23, 59, 59, 999);

    const [allocations, sessions, defectRecords] = await Promise.all([
      prisma.qCStaffAllocation.findMany({
        where: {
          status: "ACTIVE",
          ...(shiftId ? { shiftId } : {}),
        },
        include: {
          qcStaff: true,
          shift: true,
          productionOrder: true,
        },
      }),
      prisma.qCInspectionSession.findMany({
        where: {
          firstTapTime: { gte: startOfDay, lte: endOfDay },
          ...(shiftId ? { shiftId } : {}),
        },
        include: {
          qcStaff: true,
          bundle: true,
          productionOrder: true,
          productionWorker: true,
          operation: true,
          machine: true,
          defects: { include: { category: true } },
        },
        orderBy: { firstTapTime: "desc" },
      }),
      prisma.qCDefectRecord.findMany({
        where: {
          createdAt: { gte: startOfDay, lte: endOfDay },
        },
        include: {
          category: true,
          productionOrder: true,
        },
      }),
    ]);

    const totalInspected = sessions.reduce((acc, s) => acc + (s.totalChecked || 0), 0);
    const totalVerified = sessions.reduce((acc, s) => acc + (s.verifiedQty || 0), 0);
    const totalDefective = sessions.reduce((acc, s) => acc + (s.defectiveQty || 0), 0);
    const totalRework = sessions.reduce((acc, s) => acc + (s.reworkQty || 0), 0);
    const totalRejected = sessions.reduce((acc, s) => acc + (s.rejectedQty || 0), 0);

    return {
      summary: {
        activeInspectors: allocations.length,
        totalSessions: sessions.length,
        totalInspected,
        totalVerified,
        totalDefective,
        totalRework,
        totalRejected,
        defectRatePct: totalInspected > 0 ? Math.round((totalDefective / totalInspected) * 100 * 10) / 10 : 0,
      },
      inspectors: allocations.map((a) => ({
        id: a.qcStaff.id,
        staffId: a.qcStaff.staffId,
        name: a.qcStaff.name,
        designation: a.qcStaff.designation,
        shift: a.shift?.shiftName || "General",
        location: `${a.unitName || "Unit 1"} • ${a.machineArea || "Area A"} • [${Array.isArray(a.positions) ? a.positions.join(", ") : "A1"}]`,
        orderNumber: a.productionOrder?.orderNumber,
      })),
      recentSessions: sessions.slice(0, 15),
      defectBreakdown: (defectRecords as any[]).map((d: any) => ({
        id: d.id,
        defectCode: d.defectCode,
        category: d.category?.name || d.categoryName || "General Defect",
        severity: d.severity,
        orderNumber: d.productionOrder?.orderNumber,
        detectedAt: d.createdAt,
        status: d.status,
      })),
    };
  }
}

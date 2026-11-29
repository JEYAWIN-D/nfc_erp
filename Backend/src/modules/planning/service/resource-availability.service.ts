import prisma from "../../../config/prisma";

export class ResourceAvailabilityService {
  async getAvailableWorkers(opts?: { departmentId?: number; requiredSkillId?: number | null; shiftId?: number }) {
    return prisma.worker.findMany({
      where: {
        status: "ACTIVE",
        isEligibleProduction: true,
        attendanceStatus: {
          notIn: ["ABSENT", "ON_LEAVE", "absent", "on_leave"],
        },
        assignments: {
          none: {
            status: "ACTIVE",
            ...(opts?.shiftId ? { shiftId: opts.shiftId } : {})
          }
        },
        ...(opts?.departmentId ? { departmentId: opts.departmentId } : {}),
        ...(opts?.requiredSkillId
          ? { skills: { some: { skillId: opts.requiredSkillId } } }
          : {}),
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        employeeCode: true,
        nfcCardId: true,
        attendanceStatus: true,
        isEligibleProduction: true,
        designation: true,
        phone: true,
        email: true,
        departmentId: true,
        gradeId: true,
        grade: { select: { id: true, code: true, name: true, priority: true } },
        department: { select: { id: true, name: true } },
        skills: {
          select: {
            skillId: true,
            skill: { select: { id: true, name: true, code: true } }
          }
        },
        assignments: {
          where: {
            status: "ACTIVE",
            ...(opts?.shiftId ? { shiftId: opts.shiftId } : {})
          },
          take: 1,
          select: { id: true, operationId: true, shiftId: true }
        }
      },
      orderBy: { grade: { priority: "asc" } },
      take: 1000,
    });
  }

  async getAvailableMachines(opts?: { departmentId?: number; operationId?: number; shiftId?: number }) {
    return prisma.machine.findMany({
      where: {
        status: "ACTIVE",
        ...(opts?.departmentId ? { departmentId: opts.departmentId } : {}),
      },
      select: {
        id: true,
        machineCode: true,
        machineName: true,
        departmentId: true,
        machineTypeId: true,
        roomId: true,
        rowIndex: true,
        positionIndex: true,
        machineType: { select: { id: true, name: true, code: true } },
        department: { select: { id: true, name: true } },
        room: { select: { id: true, name: true } },
        assignments: {
          where: {
            status: "ACTIVE",
            ...(opts?.shiftId ? { shiftId: opts.shiftId } : {})
          },
          take: 1,
          select: { 
            id: true, 
            workerId: true, 
            operationId: true, 
            shiftId: true,
            worker: { select: { id: true, firstName: true, lastName: true, employeeCode: true } },
            operation: { select: { id: true, operationName: true, operationCode: true } },
            shift: { select: { id: true, shiftName: true, shiftCode: true } }
          }
        }
      },
      orderBy: [{ id: "asc" }],
      take: 2000,
    });
  }
}

export const resourceAvailabilityService = new ResourceAvailabilityService();

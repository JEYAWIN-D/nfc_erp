import prisma from "../../../config/prisma";
import { Prisma, AssignmentStatus } from "@prisma/client";
import { AssignmentSearchParams } from "../types/assignment.types";

export class AssignmentRepository {
  async create(data: Prisma.AssignmentUncheckedCreateInput) {
    return prisma.assignment.create({
      data,
      include: {
        worker: true,
        machine: true,
        operation: true,
        shift: true,
      },
    });
  }

  async findAll(params: AssignmentSearchParams) {
    const {
      workerId,
      machineId,
      operationId,
      shiftId,
      status,
      page = 1,
      limit = 10,
      sortBy = "createdAt",
      sortOrder = "desc"
    } = params;

    const skip = (page - 1) * limit;

    const where: Prisma.AssignmentWhereInput = {
      ...(workerId && { workerId }),
      ...(machineId && { machineId }),
      ...(operationId && { operationId }),
      ...(shiftId && { shiftId }),
      ...(status && { status }),
    };

    const [total, rawData] = await Promise.all([
      prisma.assignment.count({ where }),
      prisma.assignment.findMany({
        where,
        skip,
        take: Number(limit),
        orderBy: {
          [sortBy]: sortOrder,
        },
        include: {
          worker: true,
          machine: true,
          operation: true,
          shift: true,
        },
      })
    ]);

    // Attach active production task (and order/bundle/department/operation) for live synchronization
    const workerIds = rawData.map(a => a.workerId).filter(Boolean);
    const machineIds = rawData.map(a => a.machineId).filter(Boolean);
    const tasks = (workerIds.length > 0 || machineIds.length > 0)
      ? await prisma.productionTask.findMany({
          where: {
            OR: [
              ...(workerIds.length > 0 ? [{ workerId: { in: workerIds } }] : []),
              ...(machineIds.length > 0 ? [{ machineId: { in: machineIds } }] : []),
            ],
            status: { in: ['ASSIGNED', 'RUNNING', 'COMPLETED', 'PLANNED'] }
          },
          include: {
            productionOrder: true,
            bundle: true,
            department: true,
            operation: true,
          },
          orderBy: { id: 'desc' }
        })
      : [];

    const data = rawData.map(a => {
      const task = tasks.find(t => t.workerId === a.workerId && t.machineId === a.machineId && t.operationId === a.operationId)
        || tasks.find(t => t.workerId === a.workerId && t.machineId === a.machineId)
        || tasks.find(t => t.machineId === a.machineId)
        || tasks.find(t => t.workerId === a.workerId);

      return {
        ...a,
        productionTask: task || null
      };
    });

    return {
      total,
      page,
      limit,
      data
    };
  }

  async findById(id: number) {
    const a = await prisma.assignment.findUnique({
      where: { id },
      include: {
        worker: true,
        machine: true,
        operation: true,
        shift: true,
      },
    });

    if (!a) return null;

    const task = await prisma.productionTask.findFirst({
      where: {
        workerId: a.workerId,
        machineId: a.machineId,
        status: { in: ['ASSIGNED', 'RUNNING', 'COMPLETED', 'PLANNED'] }
      },
      include: {
        productionOrder: true,
        bundle: true,
        department: true
      },
      orderBy: { id: 'desc' }
    });

    return {
      ...a,
      productionTask: task || null
    };
  }

  async findActiveWorkerAssignment(workerId: number, shiftId?: number) {
    const where: Prisma.AssignmentWhereInput = {
      workerId,
      status: AssignmentStatus.ACTIVE,
      ...(shiftId && { shiftId })
    };
    return prisma.assignment.findFirst({
      where,
    });
  }

  async findActiveMachineAssignment(machineId: number, shiftId?: number) {
    const where: Prisma.AssignmentWhereInput = {
      machineId,
      status: AssignmentStatus.ACTIVE,
      ...(shiftId && { shiftId })
    };
    return prisma.assignment.findFirst({
      where,
    });
  }

  async releaseAssignment(id: number) {
    return prisma.assignment.update({
      where: { id },
      data: {
        status: AssignmentStatus.COMPLETED,
        releasedAt: new Date(),
      },
    });
  }

  async update(id: number, data: Prisma.AssignmentUncheckedUpdateInput) {
    return prisma.assignment.update({
      where: { id },
      data,
    });
  }
}

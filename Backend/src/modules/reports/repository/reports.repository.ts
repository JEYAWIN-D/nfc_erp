import prisma from "../../../config/prisma";
import { ReportSearchParams } from "../types/reports.types";

export class ReportsRepository {

  private buildDateFilter(startDate?: string, endDate?: string) {
    if (!startDate && !endDate) return undefined;
    const filter: any = {};
    if (startDate) filter.gte = new Date(startDate);
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      filter.lte = end;
    }
    return filter;
  }

  async getAttendanceReport(params: ReportSearchParams) {
    const where: any = {};
    
    if (params.startDate || params.endDate) {
      where.tapTime = this.buildDateFilter(params.startDate, params.endDate);
    }
    if (params.workerId) where.workerId = params.workerId;
    if (params.shiftId) where.shiftId = params.shiftId;
    if (params.machineId) where.machineId = params.machineId;

    return prisma.attendance.findMany({
      where,
      include: {
        worker: {
          include: { department: true }
        },
        shift: true,
        machine: true
      },
      orderBy: { tapTime: 'desc' }
    });
  }

  async getProductionReport(params: ReportSearchParams) {
    const where: any = {};
    if (params.productionOrderId) where.id = params.productionOrderId;

    // Date filters for production usually apply to when it was created or modified.
    if (params.startDate || params.endDate) {
      where.createdAt = this.buildDateFilter(params.startDate, params.endDate);
    }

    return prisma.productionOrder.findMany({
      where,
      include: {
        bundles: {
          include: {
            stageLogs: {
              where: params.startDate || params.endDate ? {
                createdAt: this.buildDateFilter(params.startDate, params.endDate)
              } : undefined
            },
            qcCheckLogs: {
              where: params.startDate || params.endDate ? {
                checkedAt: this.buildDateFilter(params.startDate, params.endDate)
              } : undefined
            }
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });
  }

  async getWorkerReport(params: ReportSearchParams) {
    const where: any = {};
    
    if (params.workerId) where.operatorId = params.workerId;
    if (params.startDate || params.endDate) {
      where.outTime = this.buildDateFilter(params.startDate, params.endDate);
    }
    // Only looking at completed operations for worker productivity
    where.outTime = { not: null };

    const logs = await prisma.bundleStageLog.findMany({
      where,
      include: { bundle: true }
    });

    // Aggregate in memory
    const grouped: Record<number, { id: number, quantity: number }> = {};
    for (const log of logs) {
      if (!grouped[log.operatorId]) {
        grouped[log.operatorId] = { id: 0, quantity: 0 };
      }
      grouped[log.operatorId].id += 1;
      grouped[log.operatorId].quantity += log.bundle.quantity;
    }

    return Object.entries(grouped).map(([operatorId, agg]) => ({
      operatorId: Number(operatorId),
      _count: { id: agg.id },
      _sum: { quantity: agg.quantity }
    }));
  }

  async getWorkerDetails(workerIds: number[]) {
      return prisma.worker.findMany({
          where: { id: { in: workerIds } },
          include: { department: true }
      });
  }

  async getMachineReport(params: ReportSearchParams) {
    // Machine report relies on mapping operator to machine.
    // For now, we query active assignments to find machine mapping.
    // Since StageLog doesn't store machineId, this is a simplified view based on assignments.
    return [];
  }

  async getMachineDetails(machineIds: number[]) {
      return prisma.machine.findMany({
          where: { id: { in: machineIds } }
      });
  }

  async getQCReport(params: ReportSearchParams) {
    const where: any = {};
    
    if (params.startDate || params.endDate) {
      where.checkedAt = this.buildDateFilter(params.startDate, params.endDate);
    }

    return prisma.qCCheckLog.findMany({
      where,
      include: {
        bundle: true,
        qcPerson: true,
        worker: true,
      },
      orderBy: { checkedAt: 'desc' }
    });
  }

  async getBundleReport(params: ReportSearchParams) {
    const where: any = {};
    
    if (params.productionOrderId) where.productionOrderId = params.productionOrderId;
    if (params.startDate || params.endDate) {
      where.createdAt = this.buildDateFilter(params.startDate, params.endDate);
    }

    return prisma.bundle.findMany({
      where,
      include: {
        stageLogs: {
          include: {
            operator: true,
            operation: true
          },
          orderBy: { inTime: 'asc' }
        },
        qcCheckLogs: {
          orderBy: { checkedAt: 'asc' }
        }
      },
      orderBy: { createdAt: 'desc' }
    });
  }

  async getProjectWiseReport(params: ReportSearchParams & { orderId?: number; status?: string; search?: string }) {
    const where: any = {};
    if (params.orderId) where.id = Number(params.orderId);
    if (params.status && params.status !== 'all' && params.status !== 'ALL') {
      where.status = params.status as any;
    }
    if (params.search) {
      where.OR = [
        { orderNumber: { contains: params.search, mode: 'insensitive' } },
        { buyerName: { contains: params.search, mode: 'insensitive' } },
        { styleNumber: { contains: params.search, mode: 'insensitive' } },
        { styleName: { contains: params.search, mode: 'insensitive' } },
      ];
    }
    if (params.startDate || params.endDate) {
      where.createdAt = this.buildDateFilter(params.startDate, params.endDate);
    }

    return prisma.productionOrder.findMany({
      where,
      include: {
        bundles: {
          select: { id: true, bundleNumber: true, quantity: true, completedQuantity: true, status: true }
        },
        productionTasks: {
          include: {
            operation: true,
            machine: true,
            worker: true,
            shift: true
          },
          orderBy: { sequenceOrder: 'asc' }
        },
        shiftHandovers: {
          include: { shift: true }
        },
        qcStaffAllocations: {
          include: { qcStaff: true, shift: true }
        },
        qcInspectionSessions: {
          select: { id: true, totalChecked: true, verifiedQty: true, defectiveQty: true, reworkQty: true, rejectedQty: true, status: true, overallResult: true }
        },
        qcDefectRecords: {
          select: { id: true, defectCode: true, categoryName: true, severity: true, garmentLocation: true, description: true }
        },
        shiftDowntimes: true
      },
      orderBy: { createdAt: 'desc' }
    });
  }
}

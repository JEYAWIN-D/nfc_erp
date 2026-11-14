import prisma from "../../../config/prisma";
import { Prisma, OrderStatus } from "@prisma/client";

export class ProductionOrderRepository {
  async create(data: Prisma.ProductionOrderCreateInput) {
    return prisma.productionOrder.create({ data });
  }

  async findAll() {
    const orders = await prisma.productionOrder.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        bundles: {
          select: { completedQuantity: true }
        },
        productionTasks: {
          select: { 
            workerId: true, 
            machineId: true,
            worker: { select: { firstName: true, lastName: true, employeeCode: true } },
            machine: { select: { machineName: true, machineCode: true } }
          }
        },
        _count: {
          select: { bundles: true }
        }
      }
    });

    return orders.map(order => {
      const bundleCompleted = order.bundles && order.bundles.length > 0
        ? order.bundles.reduce((acc, b) => acc + (b.completedQuantity || 0), 0)
        : order.completedQuantity;

      return {
        ...order,
        completedQuantity: bundleCompleted
      };
    });
  }

  async findById(id: number) {
    const order = await prisma.productionOrder.findUnique({
      where: { id },
      include: { 
        bundles: true,
        productionTasks: {
          select: { 
            workerId: true, 
            machineId: true,
            worker: { select: { firstName: true, lastName: true, employeeCode: true } },
            machine: { select: { machineName: true, machineCode: true } }
          }
        },
        _count: {
          select: { bundles: true }
        }
      }
    });

    if (!order) return null;

    const bundleCompleted = order.bundles && order.bundles.length > 0
      ? order.bundles.reduce((acc, b) => acc + (b.completedQuantity || 0), 0)
      : order.completedQuantity;

    return {
      ...order,
      completedQuantity: bundleCompleted
    };
  }

  async findByOrderNumber(orderNumber: string) {
    return prisma.productionOrder.findUnique({
      where: { orderNumber }
    });
  }

  async update(id: number, data: Prisma.ProductionOrderUpdateInput) {
    return prisma.productionOrder.update({
      where: { id },
      data
    });
  }

  async changeStatus(id: number, status: OrderStatus) {
    return prisma.productionOrder.update({
      where: { id },
      data: { status }
    });
  }

  async delete(id: number) {
    // 1. Unlink bundle tag assignments so physical RFID/QR tags return to AVAILABLE inventory
    await prisma.bundleTagAssignment.updateMany({
      where: { bundle: { productionOrderId: id } },
      data: { bundleId: null, status: 'AVAILABLE', releasedAt: new Date() }
    });

    // 2. Cascade delete QC logs for bundles in this order
    await prisma.qCCheckLog.deleteMany({
      where: { bundle: { productionOrderId: id } }
    });

    // 3. Cascade delete stage logs for bundles in this order
    await prisma.bundleStageLog.deleteMany({
      where: { bundle: { productionOrderId: id } }
    });

    // 4. Cascade delete production tasks
    await prisma.productionTask.deleteMany({
      where: { productionOrderId: id }
    });

    // 5. Cascade delete bundles
    await prisma.bundle.deleteMany({
      where: { productionOrderId: id }
    });

    // 6. Cascade delete ERP sync logs referencing this order
    if ((prisma as any).erp_sync_logs) {
      await (prisma as any).erp_sync_logs.deleteMany({
        where: { orderId: id }
      });
    }

    // 7. Cascade delete IoT command logs and event logs for this order
    if ((prisma as any).iot_command_logs) {
      await (prisma as any).iot_command_logs.deleteMany({
        where: { order_id: id }
      });
    }
    if ((prisma as any).iot_event_logs) {
      await (prisma as any).iot_event_logs.deleteMany({
        where: { orderId: id }
      });
    }

    // 8. Delete the production order itself
    return prisma.productionOrder.delete({
      where: { id }
    });
  }
}

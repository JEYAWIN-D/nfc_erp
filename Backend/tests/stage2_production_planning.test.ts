import request from "supertest";
import jwt from "jsonwebtoken";
import app from "../src/app";
import prisma from "../src/config/prisma";
import { getJwtSecret } from "../src/config/env";
import { iotDemoService } from "../src/modules/iot/service/iot-demo.service";

describe("Stage 2: Production Planning & Order Lifecycle", () => {
  const tag = `S2_${Date.now()}`;
  const adminToken = jwt.sign(
    { userId: 1, email: "admin@factory.com", role: "ADMIN", name: "Stage2 Admin" },
    getJwtSecret(),
    { expiresIn: "1h" }
  );

  let deptId: number;
  let gradeId: number;
  let shiftId: number;
  let mtId: number;
  let term1Id: number;
  let term2Id: number;
  let mac1Id: number;
  let mac2Id: number;
  let op1Id: number;
  let op2Id: number;
  let worker1Id: number;
  let worker2Id: number;
  const createdOrderIds: number[] = [];

  beforeAll(async () => {
    const dept = await prisma.department.findFirst();
    const grade = await prisma.workerGrade.findFirst();
    const shift = await prisma.shift.findFirst({ where: { status: "ACTIVE" } });
    const mt = await prisma.machineType.findFirst();
    if (!dept || !grade || !shift || !mt) {
      throw new Error("Missing baseline seed data for Stage 2");
    }
    deptId = dept.id;
    gradeId = grade.id;
    shiftId = shift.id;
    mtId = mt.id;

    // Create 2 isolated terminals, 2 machines, 2 operations, 2 workers
    const t1 = await prisma.terminal.create({ data: { terminalCode: `${tag}-T1`, status: "ACTIVE" } });
    const t2 = await prisma.terminal.create({ data: { terminalCode: `${tag}-T2`, status: "ACTIVE" } });
    term1Id = t1.id;
    term2Id = t2.id;

    const m1 = await prisma.machine.create({
      data: {
        machineCode: `${tag}-M1`,
        machineName: `${tag} Machine 1`,
        departmentId: deptId,
        machineTypeId: mtId,
        terminalId: term1Id,
        status: "ACTIVE",
      },
    });
    const m2 = await prisma.machine.create({
      data: {
        machineCode: `${tag}-M2`,
        machineName: `${tag} Machine 2`,
        departmentId: deptId,
        machineTypeId: mtId,
        terminalId: term2Id,
        status: "ACTIVE",
      },
    });
    mac1Id = m1.id;
    mac2Id = m2.id;

    const o1 = await prisma.operation.create({
      data: {
        operationCode: `${tag}-OP1`,
        operationName: `${tag} Step 1 Sewing`,
        standardMinuteValue: 1.5,
        displayOrder: 1,
        departmentId: deptId,
        status: "ACTIVE",
      },
    });
    const o2 = await prisma.operation.create({
      data: {
        operationCode: `${tag}-OP2`,
        operationName: `${tag} Step 2 QC`,
        standardMinuteValue: 0.5,
        displayOrder: 2,
        departmentId: deptId,
        status: "ACTIVE",
      },
    });
    op1Id = o1.id;
    op2Id = o2.id;

    const w1 = await prisma.worker.create({
      data: {
        employeeCode: `${tag}-W1`,
        nfcCardId: `${tag}-NFC1`,
        firstName: "S2_Worker",
        lastName: "One",
        departmentId: deptId,
        gradeId,
        status: "ACTIVE",
      },
    });
    const w2 = await prisma.worker.create({
      data: {
        employeeCode: `${tag}-W2`,
        nfcCardId: `${tag}-NFC2`,
        firstName: "S2_Worker",
        lastName: "Two",
        departmentId: deptId,
        gradeId,
        status: "ACTIVE",
      },
    });
    worker1Id = w1.id;
    worker2Id = w2.id;
  }, 30000);

  afterAll(async () => {
    try {
      if (createdOrderIds.length > 0) {
        await prisma.activityLog.deleteMany({ where: { productionOrderId: { in: createdOrderIds } } });
        const bundles = await prisma.bundle.findMany({ where: { productionOrderId: { in: createdOrderIds } }, select: { id: true } });
        const bIds = bundles.map((b) => b.id);
        if (bIds.length > 0) {
          await prisma.bundleTagAssignment.updateMany({
            where: { bundleId: { in: bIds } },
            data: { bundleId: null, status: "AVAILABLE", assignedAt: null },
          });
          await prisma.bundleStageLog.deleteMany({ where: { bundleId: { in: bIds } } });
          await prisma.qCCheckLog.deleteMany({ where: { bundleId: { in: bIds } } });
          await prisma.qCInspectionSession.deleteMany({ where: { bundleId: { in: bIds } } });
        }
        await prisma.productionTask.deleteMany({ where: { productionOrderId: { in: createdOrderIds } } });
        await prisma.bundle.deleteMany({ where: { productionOrderId: { in: createdOrderIds } } });
        await prisma.productionOrder.deleteMany({ where: { id: { in: createdOrderIds } } });
      }
      await prisma.attendance.deleteMany({ where: { workerId: { in: [worker1Id, worker2Id].filter(Boolean) } } });
      await prisma.assignment.deleteMany({ where: { workerId: { in: [worker1Id, worker2Id].filter(Boolean) } } });
      await prisma.worker.deleteMany({ where: { id: { in: [worker1Id, worker2Id].filter(Boolean) } } });
      await prisma.machineOperationAssignment.deleteMany({ where: { machineId: { in: [mac1Id, mac2Id].filter(Boolean) } } });
      await prisma.machine.deleteMany({ where: { id: { in: [mac1Id, mac2Id].filter(Boolean) } } });
      await prisma.terminal.deleteMany({ where: { id: { in: [term1Id, term2Id].filter(Boolean) } } });
      await prisma.operation.deleteMany({ where: { id: { in: [op1Id, op2Id].filter(Boolean) } } });
    } finally {
      await prisma.$disconnect();
    }
  }, 30000);

  describe("2.1 Order Creation, Validation & Duplicate Prevention", () => {
    let orderId: number;
    const now = new Date();
    const tomorrow = new Date(Date.now() + 86400000);

    it("S2-ORD-01: Creates a production order and prevents duplicate orderNumber", async () => {
      const res = await request(app)
        .post("/api/v1/production-orders")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          orderNumber: `PO-${tag}-01`,
          buyerName: "Stage2 Buyer",
          styleNumber: "ST-201",
          styleName: "Polo Shirt",
          color: "Black",
          size: "L",
          plannedQuantity: 20,
          plannedStartDate: now.toISOString(),
          plannedEndDate: tomorrow.toISOString(),
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      orderId = res.body.data.id;
      createdOrderIds.push(orderId);

      const dupRes = await request(app)
        .post("/api/v1/production-orders")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          orderNumber: `PO-${tag}-01`,
          buyerName: "Stage2 Buyer",
          styleNumber: "ST-201",
          styleName: "Polo Shirt",
          color: "Black",
          size: "L",
          plannedQuantity: 20,
          plannedStartDate: now.toISOString(),
          plannedEndDate: tomorrow.toISOString(),
        });
      expect(dupRes.status).toBe(400);
    });

    it("S2-ORD-02: Rejects negative/zero quantity and invalid date range (start > end)", async () => {
      const badQty = await request(app)
        .post("/api/v1/production-orders")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          orderNumber: `PO-${tag}-BAD1`,
          buyerName: "Buyer",
          styleNumber: "ST",
          styleName: "Shirt",
          color: "Red",
          size: "M",
          plannedQuantity: 0,
          plannedStartDate: now.toISOString(),
          plannedEndDate: tomorrow.toISOString(),
        });
      expect(badQty.status).toBe(400);

      const badDates = await request(app)
        .post("/api/v1/production-orders")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          orderNumber: `PO-${tag}-BAD2`,
          buyerName: "Buyer",
          styleNumber: "ST",
          styleName: "Shirt",
          color: "Red",
          size: "M",
          plannedQuantity: 10,
          plannedStartDate: tomorrow.toISOString(),
          plannedEndDate: now.toISOString(),
        });
      expect(badDates.status).toBe(400);
    });

    it("S2-PLN-01: Blocks starting production (RUNNING / IN_PROGRESS) without valid planning & allocations", async () => {
      const res = await request(app)
        .patch(`/api/v1/production-orders/${orderId}/status`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ status: "IN_PROGRESS" });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  describe("2.2 Planning Publish, SMV Calculation, Staff Allocation & Lifecycle Transitions", () => {
    let plannedOrderId: number;
    const now = new Date();
    const tomorrow = new Date(Date.now() + 86400000);

    beforeAll(async () => {
      const res = await request(app)
        .post("/api/v1/production-orders")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          orderNumber: `PO-${tag}-02`,
          buyerName: "Stage2 Lifecycle Buyer",
          styleNumber: "ST-202",
          styleName: "Hoodie",
          color: "Olive",
          size: "XL",
          plannedQuantity: 20,
          plannedStartDate: now.toISOString(),
          plannedEndDate: tomorrow.toISOString(),
        });
      plannedOrderId = res.body.data.id;
      createdOrderIds.push(plannedOrderId);
    });

    it("S2-PLN-02: Rejects assigning the same worker to multiple operations in one plan", async () => {
      const res = await request(app)
        .post("/api/v1/planning/publish")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          productionOrderId: plannedOrderId,
          bundles: [{ quantity: 10 }, { quantity: 10 }],
          operations: [op1Id, op2Id],
          operationOrder: [
            { operationId: op1Id, stepOrder: 1 },
            { operationId: op2Id, stepOrder: 2 },
          ],
          assignments: [
            { operationId: op1Id, workerId: worker1Id, machineId: mac1Id, shiftId },
            { operationId: op2Id, workerId: worker1Id, machineId: mac2Id, shiftId },
          ],
        });

      expect(res.status).toBe(400);
    });

    it("S2-PLN-03: Publishes valid plan -> generates bundles, SMV tasks, assignments, and transitions order to READY_FOR_PRODUCTION", async () => {
      const res = await request(app)
        .post("/api/v1/planning/publish")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          productionOrderId: plannedOrderId,
          bundles: [{ quantity: 10 }, { quantity: 10 }],
          operations: [op1Id, op2Id],
          operationOrder: [
            { operationId: op1Id, stepOrder: 1 },
            { operationId: op2Id, stepOrder: 2 },
          ],
          assignments: [
            { operationId: op1Id, workerId: worker1Id, machineId: mac1Id, shiftId },
            { operationId: op2Id, workerId: worker2Id, machineId: mac2Id, shiftId },
          ],
        });

      expect([200, 201]).toContain(res.status);
      expect(res.body.bundlesCreated ?? res.body.data?.bundlesCreated).toBe(2);

      const order = await prisma.productionOrder.findUnique({
        where: { id: plannedOrderId },
        include: { bundles: true, productionTasks: { orderBy: { sequenceOrder: "asc" } } },
      });

      expect(order?.status).toBe("READY_FOR_PRODUCTION");
      expect(order?.bundles).toHaveLength(2);
      expect(order?.bundles.reduce((s, b) => s + b.quantity, 0)).toBe(20);
      expect(order?.productionTasks).toHaveLength(2);

      // Verify SMV calculation: 20 * 1.5 = 30 mins for op1, 20 * 0.5 = 10 mins for op2
      const task1 = order?.productionTasks.find((t) => t.operationId === op1Id);
      const task2 = order?.productionTasks.find((t) => t.operationId === op2Id);
      expect(task1?.estimatedTime).toBe(30);
      expect(task1?.sequenceOrder).toBe(1);
      expect(task2?.estimatedTime).toBe(10);
      expect(task2?.sequenceOrder).toBe(2);
    }, 30000);

    it("S2-LIF-01: Executes order lifecycle READY_FOR_PRODUCTION -> RUNNING -> QC -> COMPLETED and rejects backwards transition COMPLETED -> PLANNED", async () => {
      // Check in both workers and advance first bundle through both steps
      await iotDemoService.toggleWorker(worker1Id);
      await iotDemoService.toggleWorker(worker2Id);

      const bundles = await prisma.bundle.findMany({
        where: { productionOrderId: plannedOrderId },
        orderBy: { id: "asc" },
      });
      const b1 = bundles[0];

      // Start Step 1 -> Order transitions to RUNNING
      await iotDemoService.advanceBundle(b1.id, worker1Id);
      let order = await prisma.productionOrder.findUnique({ where: { id: plannedOrderId } });
      expect(order?.status).toBe("RUNNING");

      // Complete Step 1 -> Start Step 2 -> Complete Step 2
      await iotDemoService.advanceBundle(b1.id, worker1Id);
      await iotDemoService.advanceBundle(b1.id, worker2Id);
      await iotDemoService.advanceBundle(b1.id, worker2Id);

      // Bundle 1 is now COMPLETED -> re-segregating bundles via publishPlan must be blocked
      const resegRes = await request(app)
        .post("/api/v1/planning/publish")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          productionOrderId: plannedOrderId,
          bundles: [{ quantity: 20 }],
          operations: [op1Id, op2Id],
          assignments: [
            { operationId: op1Id, workerId: worker1Id, machineId: mac1Id, shiftId },
            { operationId: op2Id, workerId: worker2Id, machineId: mac2Id, shiftId },
          ],
        });
      expect(resegRes.status).toBe(400);

      // Complete Bundle 2 -> Order automatically moves to QC
      const b2 = bundles[1];
      await iotDemoService.advanceBundle(b2.id, worker1Id);
      await iotDemoService.advanceBundle(b2.id, worker1Id);
      await iotDemoService.advanceBundle(b2.id, worker2Id);
      await iotDemoService.advanceBundle(b2.id, worker2Id);

      order = await prisma.productionOrder.findUnique({ where: { id: plannedOrderId } });
      expect(order?.status).toBe("QC");
      expect(order?.completedQuantity).toBe(20);

      // Transition QC -> COMPLETED
      const completeRes = await request(app)
        .patch(`/api/v1/production-orders/${plannedOrderId}/status`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ status: "COMPLETED" });
      expect(completeRes.status).toBe(200);
      expect(completeRes.body.data.status).toBe("COMPLETED");

      // Backwards transition COMPLETED -> PLANNED must be rejected!
      const backwardsRes = await request(app)
        .patch(`/api/v1/production-orders/${plannedOrderId}/status`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ status: "PLANNED" });
      expect(backwardsRes.status).toBe(400);
    }, 60000);
  });
});

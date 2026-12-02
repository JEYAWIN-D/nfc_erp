import prisma from "../src/config/prisma";
import { iotDemoService } from "../src/modules/iot/service/iot-demo.service";

describe("Staff Allocation & Bundle Execution E2E Verification", () => {
  const runTag = `QA_${Date.now()}`;
  let deptId: number;
  let gradeId: number;
  let shiftId: number;
  let terminalId: number;
  let machineId: number;
  let step1OpId: number;
  let step2OpId: number;
  let orderId: number;
  let opA: { id: number; employeeCode: string; firstName: string; lastName: string };
  let opB: { id: number; employeeCode: string; firstName: string; lastName: string };
  let opC: { id: number; employeeCode: string; firstName: string; lastName: string };
  let b001Id: number;
  let b002Id: number;
  let b003Id: number;
  let createdOp1 = false;
  let createdOp2 = false;
  let createdTagIds: number[] = [];

  beforeAll(async () => {
    const dept = await prisma.department.findFirst();
    const grade = await prisma.workerGrade.findFirst();
    const shift = await prisma.shift.findFirst();
    const terminal = await prisma.terminal.findFirst({ where: { status: "ACTIVE" } });
    const machine = await prisma.machine.findFirst({ where: { status: "ACTIVE" } });

    if (!dept || !grade || !shift || !terminal || !machine) {
      throw new Error("Missing baseline seed data (department/grade/shift/terminal/machine) in database");
    }

    deptId = dept.id;
    gradeId = grade.id;
    shiftId = shift.id;
    terminalId = terminal.id;
    machineId = machine.id;

    // Ensure two operations exist: Step 1 (non-QC) and Step 2 (Final QC)
    const existingNonQc = await prisma.operation.findFirst({
      where: {
        status: "ACTIVE",
        NOT: { operationName: { contains: "QC", mode: "insensitive" } },
      },
      orderBy: { displayOrder: "asc" },
    });
    if (existingNonQc) {
      step1OpId = existingNonQc.id;
    } else {
      const created = await prisma.operation.create({
        data: {
          operationCode: `${runTag}_OP1`,
          operationName: `${runTag} Stitching`,
          standardMinuteValue: 1.0,
          displayOrder: 1,
          status: "ACTIVE",
        },
      });
      step1OpId = created.id;
      createdOp1 = true;
    }

    const existingQc = await prisma.operation.findFirst({
      where: {
        OR: [
          { operationCode: "OP-FQC" },
          { operationName: { contains: "QC", mode: "insensitive" } },
        ],
      },
    });
    if (existingQc) {
      step2OpId = existingQc.id;
    } else {
      const created = await prisma.operation.create({
        data: {
          operationCode: `${runTag}_QC`,
          operationName: `${runTag} Final QC Check`,
          standardMinuteValue: 0.5,
          displayOrder: 99,
          status: "ACTIVE",
        },
      });
      step2OpId = created.id;
      createdOp2 = true;
    }

    // Create 3 isolated operators
    opA = await prisma.worker.create({
      data: {
        employeeCode: `${runTag}-EMP-A`,
        nfcCardId: `${runTag}-NFC-A`,
        firstName: "QA_Alice",
        lastName: "OperatorA",
        departmentId: deptId,
        gradeId,
        status: "ACTIVE",
      },
    });
    opB = await prisma.worker.create({
      data: {
        employeeCode: `${runTag}-EMP-B`,
        nfcCardId: `${runTag}-NFC-B`,
        firstName: "QA_Bob",
        lastName: "OperatorB",
        departmentId: deptId,
        gradeId,
        status: "ACTIVE",
      },
    });
    opC = await prisma.worker.create({
      data: {
        employeeCode: `${runTag}-EMP-C`,
        nfcCardId: `${runTag}-NFC-C`,
        firstName: "QA_Charlie",
        lastName: "OperatorC",
        departmentId: deptId,
        gradeId,
        status: "ACTIVE",
      },
    });

    // Create isolated Production Order + Tasks + 3 Bundles
    const order = await prisma.productionOrder.create({
      data: {
        orderNumber: `PO-${runTag}`,
        buyerName: "QA Buyer",
        styleNumber: "ST-QA-01",
        styleName: "QA Test Polo",
        color: "Navy",
        size: "M",
        plannedQuantity: 30,
        plannedStartDate: new Date(),
        plannedEndDate: new Date(Date.now() + 86400000),
        status: "READY_FOR_PRODUCTION",
      },
    });
    orderId = order.id;

    await prisma.productionTask.createMany({
      data: [
        {
          taskId: `${runTag}-T1`,
          productionOrderId: orderId,
          operationId: step1OpId,
          departmentId: deptId,
          machineId,
          workerId: opA.id,
          shiftId,
          estimatedTime: 10,
          targetQuantity: 30,
          sequenceOrder: 1,
          status: "ASSIGNED",
        },
        {
          taskId: `${runTag}-T2`,
          productionOrderId: orderId,
          operationId: step1OpId,
          departmentId: deptId,
          machineId,
          workerId: opB.id,
          shiftId,
          estimatedTime: 10,
          targetQuantity: 30,
          sequenceOrder: 1,
          status: "ASSIGNED",
        },
        {
          taskId: `${runTag}-T3`,
          productionOrderId: orderId,
          operationId: step1OpId,
          departmentId: deptId,
          machineId,
          workerId: opC.id,
          shiftId,
          estimatedTime: 10,
          targetQuantity: 30,
          sequenceOrder: 1,
          status: "ASSIGNED",
        },
        {
          taskId: `${runTag}-T4`,
          productionOrderId: orderId,
          operationId: step2OpId,
          departmentId: deptId,
          machineId,
          workerId: opA.id,
          shiftId,
          estimatedTime: 5,
          targetQuantity: 30,
          sequenceOrder: 2,
          status: "ASSIGNED",
        },
      ],
    });

    const b1 = await prisma.bundle.create({
      data: {
        bundleNumber: `${runTag}-B001`,
        productionOrderId: orderId,
        quantity: 10,
        status: "CREATED",
      },
    });
    const b2 = await prisma.bundle.create({
      data: {
        bundleNumber: `${runTag}-B002`,
        productionOrderId: orderId,
        quantity: 10,
        status: "CREATED",
      },
    });
    const b3 = await prisma.bundle.create({
      data: {
        bundleNumber: `${runTag}-B003`,
        productionOrderId: orderId,
        quantity: 10,
        status: "CREATED",
      },
    });
    b001Id = b1.id;
    b002Id = b2.id;
    b003Id = b3.id;

    // Ensure at least one BundleTagAssignment exists so stage logs are recorded
    const existingTag = await prisma.bundleTagAssignment.findFirst();
    if (!existingTag) {
      const createdTag = await prisma.bundleTagAssignment.create({
        data: {
          bundleId: b001Id,
          tagCode: `${runTag}-TAG-01`,
        },
      });
      createdTagIds.push(createdTag.id);
    }

    // Check IN Operators A, B, and C
    await iotDemoService.toggleWorker(opA.id);
    await iotDemoService.toggleWorker(opB.id);
    await iotDemoService.toggleWorker(opC.id);
  }, 30000);

  afterAll(async () => {
    try {
      const workerIds = [opA?.id, opB?.id, opC?.id].filter(Boolean) as number[];
      const bundleIds = [b001Id, b002Id, b003Id].filter(Boolean) as number[];

      if (orderId) {
        await prisma.activityLog.deleteMany({ where: { productionOrderId: orderId } });
      }
      if (bundleIds.length > 0) {
        await prisma.bundleStageLog.deleteMany({ where: { bundleId: { in: bundleIds } } });
      }
      if (createdTagIds.length > 0) {
        await prisma.bundleTagAssignment.deleteMany({ where: { id: { in: createdTagIds } } });
      }
      if (workerIds.length > 0) {
        await prisma.attendance.deleteMany({ where: { workerId: { in: workerIds } } });
      }
      if (orderId) {
        await prisma.productionTask.deleteMany({ where: { productionOrderId: orderId } });
        await prisma.bundle.deleteMany({ where: { productionOrderId: orderId } });
        await prisma.productionOrder.delete({ where: { id: orderId } });
      }
      if (workerIds.length > 0) {
        await prisma.worker.deleteMany({ where: { id: { in: workerIds } } });
      }
      if (createdOp1 && step1OpId) {
        await prisma.operation.delete({ where: { id: step1OpId } });
      }
      if (createdOp2 && step2OpId) {
        await prisma.operation.delete({ where: { id: step2OpId } });
      }
    } finally {
      await prisma.$disconnect();
    }
  }, 30000);

  it("Scenario 1 & 2: Operator A opens B001 and Operator B opens B002 simultaneously with accurate DB ownership", async () => {
    const [resA, resB] = await Promise.all([
      iotDemoService.advanceBundle(b001Id, opA.id),
      iotDemoService.advanceBundle(b002Id, opB.id),
    ]);

    expect(resA.status).toBe("IN_PROGRESS");
    expect(resB.status).toBe("IN_PROGRESS");

    const dbB1 = await prisma.bundle.findUnique({
      where: { id: b001Id },
      include: { currentWorker: true },
    });
    const dbB2 = await prisma.bundle.findUnique({
      where: { id: b002Id },
      include: { currentWorker: true },
    });

    expect(dbB1?.currentWorkerId).toBe(opA.id);
    expect(dbB1?.currentWorker?.employeeCode).toBe(opA.employeeCode);
    expect(dbB2?.currentWorkerId).toBe(opB.id);
    expect(dbB2?.currentWorker?.employeeCode).toBe(opB.employeeCode);
  }, 30000);

  it("Scenario 3: Operator C attempting to open B001 (assigned to Operator A) is rejected", async () => {
    await expect(iotDemoService.advanceBundle(b001Id, opC.id)).rejects.toThrow(/Unauthorized/i);

    const dbB1 = await prisma.bundle.findUnique({ where: { id: b001Id } });
    expect(dbB1?.status).toBe("IN_PROGRESS");
    expect(dbB1?.currentWorkerId).toBe(opA.id);
  }, 30000);

  it("Scenario 4: Operator A attempting to open B003 while B001 is still active is rejected", async () => {
    await expect(iotDemoService.advanceBundle(b003Id, opA.id)).rejects.toThrow(/already has Bundle/i);

    const activeForA = await prisma.bundle.findMany({
      where: { currentWorkerId: opA.id, status: "IN_PROGRESS" },
    });
    expect(activeForA).toHaveLength(1);
    expect(activeForA[0].id).toBe(b001Id);
  }, 30000);

  it("Scenario 5: Browser refresh (getOrderWorkflowContext) preserves B001/B002 active ownership & staff identity", async () => {
    const ctx = await iotDemoService.getOrderWorkflowContext(orderId);
    const ctxB1 = ctx.bundles.find((b: any) => b.id === b001Id);
    const ctxB2 = ctx.bundles.find((b: any) => b.id === b002Id);

    expect(ctxB1?.status).toBe("IN_PROGRESS");
    expect(ctxB1?.currentWorkerId).toBe(opA.id);
    expect(ctxB1?.currentWorker?.firstName).toBe("QA_Alice");
    expect(ctxB1?.currentWorker?.employeeCode).toBe(opA.employeeCode);

    expect(ctxB2?.status).toBe("IN_PROGRESS");
    expect(ctxB2?.currentWorkerId).toBe(opB.id);
    expect(ctxB2?.currentWorker?.firstName).toBe("QA_Bob");
    expect(ctxB2?.currentWorker?.employeeCode).toBe(opB.employeeCode);
  }, 30000);

  it("Scenario 6: Simultaneous race on B003 between two distinct operators (opC vs opA) allows strictly ONE winner", async () => {
    // Two distinct operators race to open B003 simultaneously: strictly ONE succeeds, ONE is rejected!
    const outcomes = await Promise.allSettled([
      iotDemoService.advanceBundle(b003Id, opC.id),
      iotDemoService.advanceBundle(b003Id, opA.id),
    ]);

    const fulfilled = outcomes.filter((o) => o.status === "fulfilled");
    const rejected = outcomes.filter((o) => o.status === "rejected");

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);

    const dbB3 = await prisma.bundle.findUnique({ where: { id: b003Id } });
    expect(dbB3?.status).toBe("IN_PROGRESS");
    expect(dbB3?.currentWorkerId).toBe(opC.id);
  }, 30000);

  it("Scenario 7: Operator A completes B001 Step 1 -> moves to Step 2 -> completes Step 2 -> moves to Completed History", async () => {
    // Complete Step 1
    const step1Done = await iotDemoService.advanceBundle(b001Id, opA.id);
    expect(step1Done.status).toBe("WAITING");

    const afterStep1 = await prisma.bundle.findUnique({
      where: { id: b001Id },
      include: { stageLogs: true },
    });
    expect(afterStep1?.currentWorkerId).toBeNull();
    expect(afterStep1?.currentOperationId).toBe(step2OpId);
    expect(afterStep1?.stageLogs.some((l) => l.operationId === step1OpId && l.outTime !== null && l.operatorId === opA.id)).toBe(true);

    // Start & Complete Step 2 (Final QC)
    const step2Start = await iotDemoService.advanceBundle(b001Id, opA.id);
    expect(step2Start.status).toBe("IN_PROGRESS");

    const step2Done = await iotDemoService.advanceBundle(b001Id, opA.id);
    expect(step2Done.status).toBe("COMPLETED");

    const ctxAfter = await iotDemoService.getOrderWorkflowContext(orderId);
    const completedB1 = ctxAfter.bundles.find((b: any) => b.id === b001Id);
    expect(completedB1?.status).toBe("COMPLETED");
    expect(completedB1?.currentWorkerId).toBeNull();
    expect(completedB1?.completedQuantity).toBe(10);
    expect(completedB1?.closedAt).not.toBeNull();
    // Active filter excludes COMPLETED bundles
    const activeBundles = ctxAfter.bundles.filter(
      (b: any) => b.status !== "COMPLETED" && b.status !== "QC_COMPLETED" && (b.status as string) !== "CLOSED"
    );
    expect(activeBundles.some((b: any) => b.id === b001Id)).toBe(false);
  }, 30000);
});

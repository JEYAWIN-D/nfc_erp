import request from "supertest";
import prisma from "../src/config/prisma";
import app from "../src/app";
import { iotDemoService } from "../src/modules/iot/service/iot-demo.service";

describe("Stage 4: Bundle Sequence & Production Execution (Manual & IoT/NFC)", () => {
  const tag = `S4_${Date.now()}`;
  let deptId: number;
  let gradeId: number;
  let shiftId: number;
  let mtId: number;
  let term1Id: number;
  let term2Id: number;
  let term3Id: number;
  let mac1Id: number;
  let mac2Id: number;
  let mac3Id: number;
  let op1Id: number;
  let op2Id: number;
  let opQcId: number;
  let w1: { id: number; nfcCardId: string };
  let w2: { id: number; nfcCardId: string };
  let w3: { id: number; nfcCardId: string };
  let orderId: number;
  let b1Id: number;
  let b2Id: number;
  let tag1Id: number;
  let tag2Id: number;

  beforeAll(async () => {
    const dept = await prisma.department.findFirst();
    const grade = await prisma.workerGrade.findFirst();
    const shift = await prisma.shift.findFirst({ where: { status: "ACTIVE" } });
    const mt = await prisma.machineType.findFirst();
    if (!dept || !grade || !shift || !mt) throw new Error("Missing baseline seed data for Stage 4");
    deptId = dept.id;
    gradeId = grade.id;
    shiftId = shift.id;
    mtId = mt.id;

    const t1 = await prisma.terminal.create({ data: { terminalCode: `${tag}-T1`, status: "ACTIVE" } });
    const t2 = await prisma.terminal.create({ data: { terminalCode: `${tag}-T2`, status: "ACTIVE" } });
    const t3 = await prisma.terminal.create({ data: { terminalCode: `${tag}-T3`, status: "ACTIVE" } });
    term1Id = t1.id;
    term2Id = t2.id;
    term3Id = t3.id;

    const m1 = await prisma.machine.create({ data: { machineCode: `${tag}-M1`, machineName: `${tag} M1`, departmentId: deptId, machineTypeId: mtId, terminalId: term1Id, status: "ACTIVE" } });
    const m2 = await prisma.machine.create({ data: { machineCode: `${tag}-M2`, machineName: `${tag} M2`, departmentId: deptId, machineTypeId: mtId, terminalId: term2Id, status: "ACTIVE" } });
    const m3 = await prisma.machine.create({ data: { machineCode: `${tag}-M3`, machineName: `${tag} M3`, departmentId: deptId, machineTypeId: mtId, terminalId: term3Id, status: "ACTIVE" } });
    mac1Id = m1.id;
    mac2Id = m2.id;
    mac3Id = m3.id;

    const o1 = await prisma.operation.create({ data: { operationCode: `${tag}-OP1`, operationName: `${tag} Step 1 Cutting`, standardMinuteValue: 1, displayOrder: 1, departmentId: deptId, status: "ACTIVE" } });
    const o2 = await prisma.operation.create({ data: { operationCode: `${tag}-OP2`, operationName: `${tag} Step 2 Sewing`, standardMinuteValue: 1, displayOrder: 2, departmentId: deptId, status: "ACTIVE" } });
    const oQc = await prisma.operation.create({ data: { operationCode: `${tag}-QC`, operationName: `${tag} Final QC Check`, standardMinuteValue: 0.5, displayOrder: 99, departmentId: deptId, status: "ACTIVE" } });
    op1Id = o1.id;
    op2Id = o2.id;
    opQcId = oQc.id;

    w1 = await prisma.worker.create({ data: { employeeCode: `${tag}-W1`, nfcCardId: `${tag}-NFC1`, firstName: "S4_Op1", lastName: "Step1", departmentId: deptId, gradeId, status: "ACTIVE" } });
    w2 = await prisma.worker.create({ data: { employeeCode: `${tag}-W2`, nfcCardId: `${tag}-NFC2`, firstName: "S4_Op2", lastName: "Step2", departmentId: deptId, gradeId, status: "ACTIVE" } });
    w3 = await prisma.worker.create({ data: { employeeCode: `${tag}-W3`, nfcCardId: `${tag}-NFC3`, firstName: "S4_Op3", lastName: "QC", departmentId: deptId, gradeId, status: "ACTIVE" } });

    await prisma.assignment.createMany({
      data: [
        { workerId: w1.id, machineId: mac1Id, operationId: op1Id, shiftId, status: "ACTIVE" },
        { workerId: w2.id, machineId: mac2Id, operationId: op2Id, shiftId, status: "ACTIVE" },
        { workerId: w3.id, machineId: mac3Id, operationId: opQcId, shiftId, status: "ACTIVE" },
      ],
    });

    const order = await prisma.productionOrder.create({
      data: {
        orderNumber: `PO-${tag}`,
        buyerName: "Stage4 Buyer",
        styleNumber: "ST-401",
        styleName: "Jacket",
        color: "Blue",
        size: "L",
        plannedQuantity: 20,
        plannedStartDate: new Date(),
        plannedEndDate: new Date(Date.now() + 86400000),
        status: "READY_FOR_PRODUCTION",
      },
    });
    orderId = order.id;

    await prisma.productionTask.createMany({
      data: [
        { taskId: `${tag}-T1`, productionOrderId: orderId, operationId: op1Id, departmentId: deptId, machineId: mac1Id, workerId: w1.id, shiftId, estimatedTime: 20, targetQuantity: 20, sequenceOrder: 1, status: "ASSIGNED" },
        { taskId: `${tag}-T2`, productionOrderId: orderId, operationId: op2Id, departmentId: deptId, machineId: mac2Id, workerId: w2.id, shiftId, estimatedTime: 20, targetQuantity: 20, sequenceOrder: 2, status: "ASSIGNED" },
        { taskId: `${tag}-T3`, productionOrderId: orderId, operationId: opQcId, departmentId: deptId, machineId: mac3Id, workerId: w3.id, shiftId, estimatedTime: 10, targetQuantity: 20, sequenceOrder: 3, status: "ASSIGNED" },
      ],
    });

    const b1 = await prisma.bundle.create({ data: { bundleNumber: `${tag}-B001`, productionOrderId: orderId, quantity: 10, status: "CREATED", currentOperationId: op1Id } });
    const b2 = await prisma.bundle.create({ data: { bundleNumber: `${tag}-B002`, productionOrderId: orderId, quantity: 10, status: "CREATED", currentOperationId: op1Id } });
    b1Id = b1.id;
    b2Id = b2.id;

    const tg1 = await prisma.bundleTagAssignment.create({ data: { tagCode: `${tag}-TAG1`, bundleId: b1Id, status: "ASSIGNED", assignedAt: new Date() } });
    const tg2 = await prisma.bundleTagAssignment.create({ data: { tagCode: `${tag}-TAG2`, bundleId: b2Id, status: "ASSIGNED", assignedAt: new Date() } });
    tag1Id = tg1.id;
    tag2Id = tg2.id;

    await iotDemoService.toggleWorker(w1.id);
    await iotDemoService.toggleWorker(w2.id);
    await iotDemoService.toggleWorker(w3.id);
  }, 30000);

  afterAll(async () => {
    try {
      await prisma.activityLog.deleteMany({ where: { productionOrderId: orderId } });
      await prisma.bundleStageLog.deleteMany({ where: { bundleId: { in: [b1Id, b2Id] } } });
      await prisma.bundleTagAssignment.deleteMany({ where: { id: { in: [tag1Id, tag2Id] } } });
      await prisma.productionTask.deleteMany({ where: { productionOrderId: orderId } });
      await prisma.bundle.deleteMany({ where: { productionOrderId: orderId } });
      await prisma.productionOrder.deleteMany({ where: { id: orderId } });
      await prisma.attendance.deleteMany({ where: { workerId: { in: [w1.id, w2.id, w3.id] } } });
      await prisma.assignment.deleteMany({ where: { workerId: { in: [w1.id, w2.id, w3.id] } } });
      await prisma.worker.deleteMany({ where: { id: { in: [w1.id, w2.id, w3.id] } } });
      await prisma.machine.deleteMany({ where: { id: { in: [mac1Id, mac2Id, mac3Id] } } });
      await prisma.terminal.deleteMany({ where: { id: { in: [term1Id, term2Id, term3Id] } } });
      await prisma.operation.deleteMany({ where: { id: { in: [op1Id, op2Id, opQcId] } } });
    } finally {
      await prisma.$disconnect();
    }
  }, 30000);

  it("S4-SEQ-01: Blocks Step 2 operator from claiming Step 1 bundle via both manual advanceBundle and IoT /scan", async () => {
    await expect(iotDemoService.advanceBundle(b1Id, w2.id)).rejects.toThrow(/Unauthorized/i);

    const iotStep2Bypass = await request(app)
      .post("/api/v1/iot/scan")
      .send({ tagCode: `${tag}-TAG1`, workerCardId: w2.nfcCardId, terminalCode: `${tag}-T2` });
    expect(iotStep2Bypass.status).toBe(400);
    expect(iotStep2Bypass.body.error).toMatch(/Sequential Gate/i);
  }, 30000);

  it("S4-SEQ-02: Executes full 3-step sequential flow (Step 1 -> Step 2 -> Final QC) with stageLogs, timestamps, and operator identity", async () => {
    // Step 1: Start & Complete B001 by w1
    const s1Start = await iotDemoService.advanceBundle(b1Id, w1.id);
    expect(s1Start.status).toBe("IN_PROGRESS");

    // Attempt w1 claiming B002 while B001 is active -> rejected (manual & IoT)
    await expect(iotDemoService.advanceBundle(b2Id, w1.id)).rejects.toThrow(/already has Bundle/i);
    const iotMultiBundle = await request(app)
      .post("/api/v1/iot/scan")
      .send({ tagCode: `${tag}-TAG2`, workerCardId: w1.nfcCardId, terminalCode: `${tag}-T1` });
    expect(iotMultiBundle.status).toBe(400);

    // Complete Step 1 -> released to Step 2 (WAITING)
    const s1Done = await iotDemoService.advanceBundle(b1Id, w1.id);
    expect(s1Done.status).toBe("WAITING");

    // Step 2: Start & Complete B001 by w2
    const s2Start = await iotDemoService.advanceBundle(b1Id, w2.id);
    expect(s2Start.status).toBe("IN_PROGRESS");
    const s2Done = await iotDemoService.advanceBundle(b1Id, w2.id);
    expect(s2Done.status).toBe("WAITING");

    // Step 3 (Final QC): Start & Complete B001 by w3
    const s3Start = await iotDemoService.advanceBundle(b1Id, w3.id);
    expect(s3Start.status).toBe("IN_PROGRESS");
    const s3Done = await iotDemoService.advanceBundle(b1Id, w3.id);
    expect(s3Done.status).toBe("COMPLETED");

    // Verify all 3 BundleStageLogs have accurate operators, inTime, and outTime
    const logs = await prisma.bundleStageLog.findMany({
      where: { bundleId: b1Id },
      orderBy: { id: "asc" },
    });
    expect(logs).toHaveLength(3);
    expect(logs[0].operationId).toBe(op1Id);
    expect(logs[0].operatorId).toBe(w1.id);
    expect(logs[0].outTime).not.toBeNull();
    expect(logs[1].operationId).toBe(op2Id);
    expect(logs[1].operatorId).toBe(w2.id);
    expect(logs[1].outTime).not.toBeNull();
    expect(logs[2].operationId).toBe(opQcId);
    expect(logs[2].operatorId).toBe(w3.id);
    expect(logs[2].outTime).not.toBeNull();
  }, 45000);

  it("S4-IOT-01: IoT /scan executes valid Step 1 Scan-IN and Scan-OUT with ownership & stageLog tracking", async () => {
    const scanIn = await request(app)
      .post("/api/v1/iot/scan")
      .send({ tagCode: `${tag}-TAG2`, workerCardId: w1.nfcCardId, terminalCode: `${tag}-T1` });
    expect(scanIn.status).toBe(200);
    expect(scanIn.body.data.action).toBe("SCAN_IN");

    const dbAfterIn = await prisma.bundle.findUnique({ where: { id: b2Id } });
    expect(dbAfterIn?.status).toBe("IN_PROGRESS");
    expect(dbAfterIn?.currentWorkerId).toBe(w1.id);

    const scanOut = await request(app)
      .post("/api/v1/iot/scan")
      .send({ tagCode: `${tag}-TAG2`, workerCardId: w1.nfcCardId, terminalCode: `${tag}-T1` });
    expect(scanOut.status).toBe(200);
    expect(scanOut.body.data.action).toBe("SCAN_OUT");

    const log = await prisma.bundleStageLog.findFirst({
      where: { bundleId: b2Id, operationId: op1Id },
    });
    expect(log?.operatorId).toBe(w1.id);
    expect(log?.outTime).not.toBeNull();
  }, 30000);
});

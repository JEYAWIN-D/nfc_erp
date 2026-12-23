import request from "supertest";
import jwt from "jsonwebtoken";
import app from "../src/app";
import prisma from "../src/config/prisma";
import { getJwtSecret } from "../src/config/env";
import { iotDemoService } from "../src/modules/iot/service/iot-demo.service";

describe("Stage 3: Staff Allocation & Attendance", () => {
  const tag = `S3_${Date.now()}`;
  const adminToken = jwt.sign(
    { userId: 1, email: "admin@factory.com", role: "ADMIN", name: "Stage3 Admin" },
    getJwtSecret(),
    { expiresIn: "1h" }
  );

  let deptId: number;
  let gradeId: number;
  let shiftId: number;
  let mtId: number;
  let termId: number;
  let macId: number;
  let op1Id: number;
  let op2Id: number;
  let workerId: number;
  let orderId: number;
  let bundleId: number;

  beforeAll(async () => {
    const dept = await prisma.department.findFirst();
    const grade = await prisma.workerGrade.findFirst();
    const shift = await prisma.shift.findFirst({ where: { status: "ACTIVE" } });
    const mt = await prisma.machineType.findFirst();
    if (!dept || !grade || !shift || !mt) {
      throw new Error("Missing baseline seed data for Stage 3");
    }
    deptId = dept.id;
    gradeId = grade.id;
    shiftId = shift.id;
    mtId = mt.id;

    const term = await prisma.terminal.create({ data: { terminalCode: `${tag}-TRM`, status: "ACTIVE" } });
    termId = term.id;

    const mac = await prisma.machine.create({
      data: {
        machineCode: `${tag}-MAC`,
        machineName: `${tag} Machine`,
        departmentId: deptId,
        machineTypeId: mtId,
        terminalId: termId,
        status: "ACTIVE",
      },
    });
    macId = mac.id;

    const o1 = await prisma.operation.create({
      data: {
        operationCode: `${tag}-OP1`,
        operationName: `${tag} Stitching`,
        standardMinuteValue: 1.0,
        displayOrder: 1,
        departmentId: deptId,
        status: "ACTIVE",
      },
    });
    const o2 = await prisma.operation.create({
      data: {
        operationCode: `${tag}-OP2`,
        operationName: `${tag} Final QC`,
        standardMinuteValue: 0.5,
        displayOrder: 2,
        departmentId: deptId,
        status: "ACTIVE",
      },
    });
    op1Id = o1.id;
    op2Id = o2.id;

    const w = await prisma.worker.create({
      data: {
        employeeCode: `${tag}-EMP`,
        nfcCardId: `${tag}-NFC`,
        firstName: "Stage3",
        lastName: "Operator",
        departmentId: deptId,
        gradeId,
        status: "ACTIVE",
      },
    });
    workerId = w.id;

    const order = await prisma.productionOrder.create({
      data: {
        orderNumber: `PO-${tag}`,
        buyerName: "Stage3 Buyer",
        styleNumber: "ST-301",
        styleName: "T-Shirt",
        color: "White",
        size: "M",
        plannedQuantity: 10,
        plannedStartDate: new Date(),
        plannedEndDate: new Date(Date.now() + 86400000),
        status: "READY_FOR_PRODUCTION",
      },
    });
    orderId = order.id;

    await prisma.productionTask.createMany({
      data: [
        {
          taskId: `${tag}-T1`,
          productionOrderId: orderId,
          operationId: op1Id,
          departmentId: deptId,
          machineId: macId,
          workerId,
          shiftId,
          estimatedTime: 10,
          targetQuantity: 10,
          sequenceOrder: 1,
          status: "ASSIGNED",
        },
        {
          taskId: `${tag}-T2`,
          productionOrderId: orderId,
          operationId: op2Id,
          departmentId: deptId,
          machineId: macId,
          workerId,
          shiftId,
          estimatedTime: 5,
          targetQuantity: 10,
          sequenceOrder: 2,
          status: "ASSIGNED",
        },
      ],
    });

    const b = await prisma.bundle.create({
      data: {
        bundleNumber: `${tag}-B001`,
        productionOrderId: orderId,
        quantity: 10,
        status: "CREATED",
      },
    });
    bundleId = b.id;
  }, 30000);

  afterAll(async () => {
    try {
      await prisma.activityLog.deleteMany({ where: { productionOrderId: orderId } });
      await prisma.bundleStageLog.deleteMany({ where: { bundleId } });
      await prisma.productionTask.deleteMany({ where: { productionOrderId: orderId } });
      await prisma.bundle.deleteMany({ where: { productionOrderId: orderId } });
      await prisma.productionOrder.deleteMany({ where: { id: orderId } });
      await prisma.attendance.deleteMany({ where: { OR: [{ workerId }, { terminalId: termId }] } });
      await prisma.assignment.deleteMany({ where: { workerId } });
      await prisma.machineOperationAssignment.deleteMany({ where: { machineId: macId } });
      await prisma.worker.deleteMany({ where: { id: workerId } });
      await prisma.machine.deleteMany({ where: { id: macId } });
      await prisma.terminal.deleteMany({ where: { id: termId } });
      await prisma.operation.deleteMany({ where: { id: { in: [op1Id, op2Id] } } });
    } finally {
      await prisma.$disconnect();
    }
  }, 30000);

  it("S3-ASN-01: Allocates worker to operation, machine, and shift via API", async () => {
    const res = await request(app)
      .post("/api/v1/assignments")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        workerId,
        machineId: macId,
        operationId: op1Id,
        shiftId,
      });

    expect(res.status).toBe(201);
    expect(res.body.data.workerId).toBe(workerId);
    expect(res.body.data.machineId).toBe(macId);
    expect(res.body.data.operationId).toBe(op1Id);
    expect(res.body.data.shiftId).toBe(shiftId);
  }, 30000);

  it("S3-ATT-01: Blocks absent operator from starting bundle production", async () => {
    await expect(iotDemoService.advanceBundle(bundleId, workerId)).rejects.toThrow(/Absent/i);
  }, 30000);

  it("S3-ATT-02: IoT tap clocks IN worker; duplicate IN via IoT tap or manual API is rejected", async () => {
    const tapIn = await request(app)
      .post("/api/v1/attendance/tap")
      .send({
        workerId,
        terminalId: termId,
        attendanceType: "IN",
      });
    expect(tapIn.status).toBe(201);

    const dupTapIn = await request(app)
      .post("/api/v1/attendance/tap")
      .send({
        workerId,
        terminalId: termId,
        attendanceType: "IN",
      });
    expect(dupTapIn.status).toBe(400);

    const dupManualIn = await request(app)
      .post("/api/v1/attendance/manual")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        workerId,
        attendanceType: "IN",
      });
    expect(dupManualIn.status).toBe(400);
  }, 30000);

  it("S3-ATT-03: Blocks worker check-out across IoT tap, manual API, and demo toggle while holding active bundle", async () => {
    const started = await iotDemoService.advanceBundle(bundleId, workerId);
    expect(started.status).toBe("IN_PROGRESS");

    const tapOut = await request(app)
      .post("/api/v1/attendance/tap")
      .send({
        workerId,
        terminalId: termId,
        attendanceType: "OUT",
      });
    expect(tapOut.status).toBe(400);

    const manualOut = await request(app)
      .post("/api/v1/attendance/manual")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        workerId,
        attendanceType: "OUT",
      });
    expect(manualOut.status).toBe(400);

    await expect(iotDemoService.toggleWorker(workerId)).rejects.toThrow(/in progress/i);
  }, 30000);

  it("S3-ATT-04 & S3-ATT-05: Allows check-out after completing active bundle, rejects duplicate OUT, and preserves history", async () => {
    // Complete Step 1 -> release to Step 2 (no longer owned by workerId)
    const step1Done = await iotDemoService.advanceBundle(bundleId, workerId);
    expect(step1Done.status).toBe("WAITING");

    const tapOut = await request(app)
      .post("/api/v1/attendance/tap")
      .send({
        workerId,
        terminalId: termId,
        attendanceType: "OUT",
      });
    expect(tapOut.status).toBe(201);

    const dupManualOut = await request(app)
      .post("/api/v1/attendance/manual")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        workerId,
        attendanceType: "OUT",
      });
    expect(dupManualOut.status).toBe(400);

    const histRes = await request(app)
      .get(`/api/v1/attendance/worker/${workerId}`)
      .set("Authorization", `Bearer ${adminToken}`);
    expect(histRes.status).toBe(200);
    const records = histRes.body.data;
    expect(records.length).toBe(2);
    expect(records.map((r: any) => r.attendanceType).sort()).toEqual(["IN", "OUT"]);
  }, 30000);
});

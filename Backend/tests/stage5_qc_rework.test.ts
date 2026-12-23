import request from "supertest";
import jwt from "jsonwebtoken";
import app from "../src/app";
import prisma from "../src/config/prisma";
import { getJwtSecret } from "../src/config/env";

describe("Stage 5: QC & Rework Workflow", () => {
  const tag = `S5_${Date.now()}`;
  const adminToken = jwt.sign(
    { userId: 1, email: "admin@factory.com", role: "ADMIN", name: "Stage5 Admin" },
    getJwtSecret(),
    { expiresIn: "1h" }
  );

  let deptId: number;
  let gradeId: number;
  let shiftId: number;
  let floorId: number;
  let roomId: number;
  let qcStaffId: number;
  let qcWorkerId: number;
  let orderId: number;
  let bundleId: number;
  let tagId: number;
  let allocationId: number;
  let sessionId: string;
  let defectCatId: number;

  beforeAll(async () => {
    const dept = await prisma.department.findFirst();
    const grade = await prisma.workerGrade.findFirst();
    const shift = await prisma.shift.findFirst({ where: { status: "ACTIVE" } });
    if (!dept || !grade || !shift) throw new Error("Missing baseline seed data for Stage 5");
    deptId = dept.id;
    gradeId = grade.id;
    shiftId = shift.id;

    const floor = await prisma.floor.create({
      data: { name: `${tag} Floor`, floorNumber: 800 + Math.floor(Math.random() * 90), status: "ACTIVE" },
    });
    floorId = floor.id;

    const room = await prisma.room.create({
      data: { name: `${tag} QC Room`, floorId, rowsCount: 1, machinesPerRow: 1, status: "ACTIVE" },
    });
    roomId = room.id;

    // Worker record for QCCheckService (qcPersonId references workers.id)
    const qcw = await prisma.worker.create({
      data: {
        employeeCode: `${tag}-QCW`,
        nfcCardId: `${tag}-QCW-NFC`,
        firstName: "S5_Inspector",
        lastName: "QC",
        designation: "QC Inspector",
        departmentId: deptId,
        gradeId,
        status: "ACTIVE",
      },
    });
    qcWorkerId = qcw.id;

    const order = await prisma.productionOrder.create({
      data: {
        orderNumber: `PO-${tag}`,
        buyerName: "Stage5 Buyer",
        styleNumber: "ST-501",
        styleName: "Denim Jacket",
        color: "Indigo",
        size: "L",
        plannedQuantity: 100,
        plannedStartDate: new Date(),
        plannedEndDate: new Date(Date.now() + 86400000),
        status: "QC",
      },
    });
    orderId = order.id;

    const bundle = await prisma.bundle.create({
      data: {
        bundleNumber: `${tag}-B001`,
        productionOrderId: orderId,
        quantity: 100,
        status: "IN_PROGRESS",
      },
    });
    bundleId = bundle.id;

    const tg = await prisma.bundleTagAssignment.create({
      data: {
        tagCode: `${tag}-TAG`,
        bundleId,
        status: "ASSIGNED",
        assignedAt: new Date(),
      },
    });
    tagId = tg.id;

    const cat = await prisma.qCDefectCategory.create({
      data: { code: `${tag}-CAT`, name: `${tag} Broken Stitch`, status: "ACTIVE" },
    });
    defectCatId = cat.id;
  }, 30000);

  afterAll(async () => {
    try {
      await prisma.qCCheckLog.deleteMany({ where: { bundleId } });
      await prisma.qCDefectRecord.deleteMany({ where: { productionOrderId: orderId } });
      await prisma.qCInspectionSession.deleteMany({ where: { productionOrderId: orderId } });
      await prisma.qCStaffAllocationHistory.deleteMany({ where: { productionOrderId: orderId } });
      await prisma.qCStaffAllocation.deleteMany({ where: { productionOrderId: orderId } });
      if (qcStaffId) {
        await prisma.qCStaff.deleteMany({ where: { id: qcStaffId } });
      }
      await prisma.qCDefectCategory.deleteMany({ where: { id: defectCatId } });
      await prisma.bundleTagAssignment.deleteMany({ where: { id: tagId } });
      await prisma.bundle.deleteMany({ where: { id: bundleId } });
      await prisma.productionOrder.deleteMany({ where: { id: orderId } });
      await prisma.worker.deleteMany({ where: { id: qcWorkerId } });
      await prisma.room.deleteMany({ where: { id: roomId } });
      await prisma.floor.deleteMany({ where: { id: floorId } });
    } finally {
      await prisma.$disconnect();
    }
  }, 30000);

  it("S5-STF-01: Creates QC staff and allocates to production order; rejects unknown inspector tap", async () => {
    const createStaffRes = await request(app)
      .post("/api/v1/qc-staff")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        staffId: `${tag}-QCS`,
        name: "QA QC Inspector",
        nfcCardId: `${tag}-QCS-NFC`,
        designation: "QC Inspector",
        assignedShiftId: shiftId,
        floorId,
        attendanceStatus: "PRESENT",
      });
    expect([200, 201]).toContain(createStaffRes.status);
    qcStaffId = createStaffRes.body.data.id;

    const allocRes = await request(app)
      .post("/api/v1/qc/allocations")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        qcStaffId,
        productionOrderId: orderId,
        floorId,
        roomId,
        shiftId,
        responsibilities: ["FINAL_QC"],
      });
    expect([200, 201]).toContain(allocRes.status);
    allocationId = allocRes.body.data.id;

    // Unauthorized unknown RFID card tap must be rejected
    const badTapRes = await request(app)
      .post("/api/v1/qc/tap")
      .send({ nfcCardId: `${tag}-UNKNOWN-CARD` });
    expect(badTapRes.status).toBeGreaterThanOrEqual(400);
  }, 30000);

  it("S5-TAP-01 & S5-VAL-01: Starts QC session via /qc/tap, enforces Total = Pass + Reject + Rework, and prevents overwrite", async () => {
    const tapRes = await request(app)
      .post("/api/v1/qc/tap")
      .send({ nfcCardId: `${tag}-QCS-NFC` });
    expect(tapRes.status).toBe(200);
    expect(tapRes.body.data.action).toBe("FIRST_TAP_START");
    sessionId = tapRes.body.data.session.id;

    // Invalid quantity combination: 85 + 50 + 10 = 145 != 100 -> rejected (400)
    const badSubmit = await request(app)
      .post(`/api/v1/qc/sessions/${sessionId}/submit`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        totalChecked: 100,
        verifiedQty: 85,
        rejectedQty: 50,
        reworkQty: 10,
        defectiveQty: 0,
        overallResult: "REWORK",
      });
    expect(badSubmit.status).toBe(400);

    // Valid quantity combination: 85 Pass + 5 Reject + 10 Rework = 100
    const goodSubmit = await request(app)
      .post(`/api/v1/qc/sessions/${sessionId}/submit`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        totalChecked: 100,
        verifiedQty: 85,
        rejectedQty: 5,
        reworkQty: 10,
        defectiveQty: 0,
        overallResult: "REWORK",
        defects: [
          {
            categoryId: defectCatId,
            categoryName: `${tag} Broken Stitch`,
            severity: "MAJOR",
            defectQty: 10,
            garmentLocation: "Collar",
          },
        ],
      });
    expect(goodSubmit.status).toBe(200);
    expect(goodSubmit.body.data.defects).toHaveLength(1);

    // Supervisor close session, then attempt to overwrite -> must be rejected (409)
    const closeRes = await request(app)
      .post(`/api/v1/qc/sessions/${sessionId}/supervisor-close`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ reason: "QA final verification", supervisorName: "QA Supervisor", forcedResult: "REWORK" });
    expect(closeRes.status).toBe(200);

    const overwriteRes = await request(app)
      .post(`/api/v1/qc/sessions/${sessionId}/submit`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        totalChecked: 100,
        verifiedQty: 100,
        rejectedQty: 0,
        reworkQty: 0,
        defectiveQty: 0,
        overallResult: "PASS",
      });
    expect(overwriteRes.status).toBe(409);
  }, 30000);

  it("S5-RWK-01: QC-Check rejects mismatched Pass+Reject+Rework; processes REWORK then PASS preserving genealogy", async () => {
    // Mismatched piece count: 85 + 5 + 5 = 95 != 100 -> rejected (400)
    const badCheck = await request(app)
      .post("/api/v1/qc-checks")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        bundleId,
        tagId,
        qcPersonId: qcWorkerId,
        qcTier: "FINAL_QC",
        status: "REWORK",
        passQuantity: 85,
        rejectQuantity: 5,
        reworkQuantity: 5,
      });
    expect(badCheck.status).toBe(400);

    // Valid REWORK check: 85 Pass + 5 Reject + 10 Rework = 100 -> bundle status becomes REWORK
    const reworkCheck = await request(app)
      .post("/api/v1/qc-checks")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        bundleId,
        tagId,
        qcPersonId: qcWorkerId,
        qcTier: "FINAL_QC",
        status: "REWORK",
        passQuantity: 85,
        rejectQuantity: 5,
        reworkQuantity: 10,
        defectNotes: "10 pcs sent to collar rework",
      });
    expect(reworkCheck.status).toBe(201);

    const dbAfterRework = await prisma.bundle.findUnique({ where: { id: bundleId } });
    expect(dbAfterRework?.status).toBe("REWORK");

    // Rework completed -> Final QC PASS (100 Pass) -> bundle QC_COMPLETED, tag AVAILABLE, order COMPLETED
    const passCheck = await request(app)
      .post("/api/v1/qc-checks")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        bundleId,
        tagId,
        qcPersonId: qcWorkerId,
        qcTier: "FINAL_QC",
        status: "PASS",
        passQuantity: 100,
        rejectQuantity: 0,
        reworkQuantity: 0,
      });
    expect(passCheck.status).toBe(201);

    const dbAfterPass = await prisma.bundle.findUnique({
      where: { id: bundleId },
      include: { qcCheckLogs: true },
    });
    expect(dbAfterPass?.status).toBe("QC_COMPLETED");
    expect(dbAfterPass?.qcCheckLogs).toHaveLength(2); // Both REWORK and PASS preserved in genealogy

    const dbTag = await prisma.bundleTagAssignment.findUnique({ where: { id: tagId } });
    expect(dbTag?.status).toBe("AVAILABLE");
    expect(dbTag?.bundleId).toBeNull();
  }, 30000);
});

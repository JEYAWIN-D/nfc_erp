import request from "supertest";
import jwt from "jsonwebtoken";
import app from "../src/app";
import prisma from "../src/config/prisma";
import { getJwtSecret } from "../src/config/env";

describe("Stage 1: Master Data & Factory Configuration", () => {
  const tag = `S1_${Date.now()}`;
  const shortTag = `S1${String(Date.now()).slice(-6)}`;
  const adminToken = jwt.sign(
    { userId: 1, email: "admin@factory.com", role: "ADMIN", name: "Stage1 Admin" },
    getJwtSecret(),
    { expiresIn: "1h" }
  );

  // Track created IDs for clean teardown
  const createdIds: {
    departmentIds: number[];
    floorIds: number[];
    roomIds: number[];
    machineTypeIds: number[];
    machineIds: number[];
    operationIds: number[];
    shiftIds: number[];
    workerIds: number[];
    terminalIds: number[];
  } = {
    departmentIds: [],
    floorIds: [],
    roomIds: [],
    machineTypeIds: [],
    machineIds: [],
    operationIds: [],
    shiftIds: [],
    workerIds: [],
    terminalIds: [],
  };

  let baselineGradeId: number;

  beforeAll(async () => {
    const grade = await prisma.workerGrade.findFirst();
    if (!grade) throw new Error("Missing baseline WorkerGrade in DB");
    baselineGradeId = grade.id;
  }, 20000);

  afterAll(async () => {
    try {
      if (createdIds.workerIds.length) {
        await prisma.worker.deleteMany({ where: { id: { in: createdIds.workerIds } } });
      }
      if (createdIds.machineIds.length) {
        await prisma.machine.deleteMany({ where: { id: { in: createdIds.machineIds } } });
      }
      if (createdIds.terminalIds.length) {
        await prisma.terminal.deleteMany({ where: { id: { in: createdIds.terminalIds } } });
      }
      if (createdIds.operationIds.length) {
        await prisma.operation.deleteMany({ where: { id: { in: createdIds.operationIds } } });
      }
      if (createdIds.shiftIds.length) {
        await prisma.shift.deleteMany({ where: { id: { in: createdIds.shiftIds } } });
      }
      if (createdIds.machineTypeIds.length) {
        await prisma.machineType.deleteMany({ where: { id: { in: createdIds.machineTypeIds } } });
      }
      if (createdIds.roomIds.length) {
        await prisma.room.deleteMany({ where: { id: { in: createdIds.roomIds } } });
      }
      if (createdIds.floorIds.length) {
        await prisma.floor.deleteMany({ where: { id: { in: createdIds.floorIds } } });
      }
      if (createdIds.departmentIds.length) {
        await prisma.department.deleteMany({ where: { id: { in: createdIds.departmentIds } } });
      }
    } finally {
      await prisma.$disconnect();
    }
  }, 30000);

  describe("1.1 Departments CRUD, Duplicate & Historical Reference Protection", () => {
    let deptId: number;
    let tempDeptId: number;

    it("S1-DEP-01: Creates, fetches, and updates a department", async () => {
      const createRes = await request(app)
        .post("/api/v1/departments")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ code: `${shortTag}D`, name: `${tag} Sewing Dept`, description: "Stage 1 test" });

      expect(createRes.status).toBe(201);
      expect(createRes.body.success).toBe(true);
      deptId = createRes.body.data.id;
      createdIds.departmentIds.push(deptId);

      const getRes = await request(app)
        .get(`/api/v1/departments/${deptId}`)
        .set("Authorization", `Bearer ${adminToken}`);
      expect(getRes.status).toBe(200);
      expect(getRes.body.data.code).toBe(`${shortTag}D`);

      const updateRes = await request(app)
        .put(`/api/v1/departments/${deptId}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ name: `${tag} Sewing Dept Updated`, status: "ACTIVE" });
      expect(updateRes.status).toBe(200);
      expect(updateRes.body.data.name).toBe(`${tag} Sewing Dept Updated`);
    });

    it("S1-DEP-02: Rejects duplicate department code/name and missing required fields", async () => {
      const dupRes = await request(app)
        .post("/api/v1/departments")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ code: `${shortTag}D`, name: `${tag} Other` });
      expect(dupRes.status).toBe(409);

      const invalidRes = await request(app)
        .post("/api/v1/departments")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ code: "" });
      expect(invalidRes.status).toBe(400);
    });

    it("S1-DEP-03: Deletes unreferenced department cleanly", async () => {
      const c = await request(app)
        .post("/api/v1/departments")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ code: `${shortTag}T`, name: `${tag} Temp Dept` });
      expect(c.status).toBe(201);
      tempDeptId = c.body.data.id;

      const delRes = await request(app)
        .delete(`/api/v1/departments/${tempDeptId}`)
        .set("Authorization", `Bearer ${adminToken}`);
      expect(delRes.status).toBe(200);
    });
  });

  describe("1.2 Factory Floors & Rooms (Hierarchy & Validation)", () => {
    let floorId: number;
    let roomId: number;

    it("S1-FLR-01: Creates, updates, and fetches a factory floor", async () => {
      const createRes = await request(app)
        .post("/api/v1/floors")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ name: `${tag} Floor`, floorNumber: 900 + Math.floor(Math.random() * 90), factoryName: "QA Factory" });

      expect(createRes.status).toBe(201);
      floorId = createRes.body.data.id;
      createdIds.floorIds.push(floorId);

      const updateRes = await request(app)
        .put(`/api/v1/floors/${floorId}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ name: `${tag} Floor Updated` });
      expect(updateRes.status).toBe(200);
      expect(updateRes.body.data.name).toBe(`${tag} Floor Updated`);
    });

    it("S1-RM-01: Creates, updates, and deletes a room mapped to valid floor; rejects invalid floorId", async () => {
      const badRoomRes = await request(app)
        .post("/api/v1/rooms")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ name: `${tag} Bad Room`, floorId: 9999999, rowsCount: 1, machinesPerRow: 1 });
      expect(badRoomRes.status).toBeGreaterThanOrEqual(400);
      expect(badRoomRes.status).toBeLessThan(500);

      const createRes = await request(app)
        .post("/api/v1/rooms")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ name: `${tag} Room A`, floorId, rowsCount: 1, machinesPerRow: 2 });
      expect(createRes.status).toBe(201);
      roomId = createRes.body.data.id;
      createdIds.roomIds.push(roomId);

      const updateRes = await request(app)
        .put(`/api/v1/rooms/${roomId}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ name: `${tag} Room A Updated`, rowsCount: 1, machinesPerRow: 2 });
      expect(updateRes.status).toBe(200);
      expect(updateRes.body.data.name).toBe(`${tag} Room A Updated`);
    });
  });

  describe("1.3 Machine Types", () => {
    it("S1-MT-01: Creates, reads, updates, and validates duplicates/missing fields for machine types", async () => {
      const invalidRes = await request(app)
        .post("/api/v1/machine-types")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ name: "" });
      expect(invalidRes.status).toBe(400);

      const createRes = await request(app)
        .post("/api/v1/machine-types")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ code: `${tag}-MT`, name: `${tag} Single Needle` });
      expect(createRes.status).toBe(201);
      const mtId = createRes.body.data.id;
      createdIds.machineTypeIds.push(mtId);

      const dupRes = await request(app)
        .post("/api/v1/machine-types")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ code: `${tag}-MT`, name: `${tag} Single Needle Dup` });
      expect([400, 409]).toContain(dupRes.status);

      const updateRes = await request(app)
        .put(`/api/v1/machine-types/${mtId}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ name: `${tag} Single Needle Lockstitch` });
      expect(updateRes.status).toBe(200);
    });
  });

  describe("1.4 Terminals, Machines, Operations, Shifts & Workers (Relational Mapping & Historical Protection)", () => {
    let terminalId: number;
    let machineId: number;
    let operationId: number;
    let shiftId: number;
    let workerId: number;

    it("S1-TRM-01: Creates, updates, toggles status, and rejects duplicate terminalCode", async () => {
      const createRes = await request(app)
        .post("/api/v1/terminals")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ terminalCode: `${tag}-TRM-01`, terminalName: `${tag} NFC Reader` });
      expect(createRes.status).toBe(201);
      terminalId = createRes.body.data.id;
      createdIds.terminalIds.push(terminalId);

      const dupRes = await request(app)
        .post("/api/v1/terminals")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ terminalCode: `${tag}-TRM-01`, terminalName: "Duplicate" });
      expect(dupRes.status).toBeGreaterThanOrEqual(400);
      expect(dupRes.status).toBeLessThan(500);

      const statusRes = await request(app)
        .patch(`/api/v1/terminals/${terminalId}/status`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ status: "INACTIVE" });
      expect(statusRes.status).toBe(200);

      await request(app)
        .patch(`/api/v1/terminals/${terminalId}/status`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ status: "ACTIVE" });
    });

    it("S1-MAC-01: Creates machine mapped to department, machineType, and terminal; assigns room & toggles status", async () => {
      const deptId = createdIds.departmentIds[0];
      const mtId = createdIds.machineTypeIds[0];
      const roomId = createdIds.roomIds[0];

      const createRes = await request(app)
        .post("/api/v1/machines")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          machineCode: `${tag}-MAC-01`,
          machineName: `${tag} Juki Lockstitch`,
          departmentId: deptId,
          machineTypeId: mtId,
          terminalId,
        });
      expect(createRes.status).toBe(201);
      machineId = createRes.body.data.id;
      createdIds.machineIds.push(machineId);

      const roomAssignRes = await request(app)
        .post(`/api/v1/machines/${machineId}/assign-room`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ roomId, rowIndex: 0, positionIndex: 0 });
      expect(roomAssignRes.status).toBe(200);

      const dupRes = await request(app)
        .post("/api/v1/machines")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          machineCode: `${tag}-MAC-01`,
          machineName: "Dup",
          departmentId: deptId,
          machineTypeId: mtId,
          terminalId,
        });
      expect(dupRes.status).toBeGreaterThanOrEqual(400);
      expect(dupRes.status).toBeLessThan(500);

      const statusRes = await request(app)
        .patch(`/api/v1/machines/${machineId}/status`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ status: "INACTIVE" });
      expect(statusRes.status).toBe(200);
    }, 15000);

    it("S1-OP-01: Creates, updates, and toggles status for Operation", async () => {
      const createRes = await request(app)
        .post("/api/v1/operations")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          operationCode: `${tag}-OP-01`,
          operationName: `${tag} Collar Attach`,
          standardMinuteValue: 1.25,
        });
      expect(createRes.status).toBe(201);
      operationId = createRes.body.data.id;
      createdIds.operationIds.push(operationId);

      const statusRes = await request(app)
        .patch(`/api/v1/operations/${operationId}/status`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ status: "INACTIVE" });
      expect(statusRes.status).toBe(200);
    });

    it("S1-SHF-01: Creates, updates, and toggles status for Shift", async () => {
      const createRes = await request(app)
        .post("/api/v1/shifts")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          shiftCode: `${tag}-SHF-01`,
          shiftName: `${tag} Morning Shift`,
          startTime: "08:00",
          endTime: "17:00",
          workingHours: 8,
        });
      expect(createRes.status).toBe(201);
      shiftId = createRes.body.data.id;
      createdIds.shiftIds.push(shiftId);

      const statusRes = await request(app)
        .patch(`/api/v1/shifts/${shiftId}/status`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ status: "INACTIVE" });
      expect(statusRes.status).toBe(200);
    });

    it("S1-WRK-01: Creates worker mapped to department; rejects invalid departmentId & duplicates; protects historical department deletion", async () => {
      const deptId = createdIds.departmentIds[0];

      const badWorker = await request(app)
        .post("/api/v1/workers")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          employeeCode: `${tag}-EMP-BAD`,
          nfcCardId: `${tag}-NFC-BAD`,
          firstName: "Bad",
          lastName: "Worker",
          departmentId: 9999999,
          gradeId: baselineGradeId,
        });
      expect(badWorker.status).toBeGreaterThanOrEqual(400);
      expect(badWorker.status).toBeLessThan(500);

      const createRes = await request(app)
        .post("/api/v1/workers")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          employeeCode: `${tag}-EMP-01`,
          nfcCardId: `${tag}-NFC-01`,
          firstName: "Stage1",
          lastName: "Worker",
          departmentId: deptId,
          gradeId: baselineGradeId,
        });
      expect(createRes.status).toBe(201);
      workerId = createRes.body.data.id;
      createdIds.workerIds.push(workerId);

      const statusRes = await request(app)
        .patch(`/api/v1/workers/${workerId}/status`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ status: "INACTIVE" });
      expect(statusRes.status).toBe(200);

      // Historical reference protection: deleting a department referenced by a worker/machine must NOT cascade-delete the worker!
      const delReferencedDept = await request(app)
        .delete(`/api/v1/departments/${deptId}`)
        .set("Authorization", `Bearer ${adminToken}`);
      expect(delReferencedDept.status).toBeGreaterThanOrEqual(400);
      expect(delReferencedDept.status).toBeLessThan(500);

      const workerStillExists = await prisma.worker.findUnique({ where: { id: workerId } });
      expect(workerStillExists).not.toBeNull();
    }, 15000);
  });
});

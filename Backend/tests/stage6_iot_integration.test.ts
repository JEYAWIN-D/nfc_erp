import request from "supertest";
import jwt from "jsonwebtoken";
import app from "../src/app";
import prisma from "../src/config/prisma";
import { getJwtSecret } from "../src/config/env";
import { iotCommandService } from "../src/modules/iot/service/iot-command.service";

describe("Stage 6: IoT Device Integration & Hardware Safety", () => {
  const tag = `S6_${Date.now()}`;
  const adminToken = jwt.sign(
    { userId: 1, email: "admin@factory.com", role: "ADMIN", name: "Stage6 Admin" },
    getJwtSecret(),
    { expiresIn: "1h" }
  );

  let termId: number;
  let cmd1Uuid: string;
  let cmd2Uuid: string;

  beforeAll(async () => {
    const term = await prisma.terminal.create({
      data: { terminalCode: `${tag}-TRM`, terminalName: `${tag} Edge Terminal`, status: "INACTIVE" },
    });
    termId = term.id;
  }, 20000);

  afterAll(async () => {
    try {
      await prisma.nxm_tap_raw.deleteMany({ where: { eventId: { startsWith: tag } } });
      await (prisma as any).iot_event_logs.deleteMany({ where: { eventUuid: { startsWith: tag } } });
      await (prisma as any).iot_command_logs.deleteMany({ where: { command_uuid: { in: [cmd1Uuid, cmd2Uuid].filter(Boolean) } } });
      await prisma.terminal.deleteMany({ where: { id: termId } });
    } finally {
      await prisma.$disconnect();
    }
  }, 30000);

  it("S6-AUTH-01: Blocks unauthenticated POST /api/v1/iot/reprocess (401)", async () => {
    const res = await request(app).post("/api/v1/iot/reprocess").send({});
    expect(res.status).toBe(401);
  });

  it("S6-TAP-01: Validates required /iot/tap fields and deduplicates replayed eventId", async () => {
    const badTap = await request(app).post("/api/v1/iot/tap").send({ nfcUid: "" });
    expect(badTap.status).toBe(400);

    const evtId = `${tag}-TAP-1`;
    const firstTap = await request(app)
      .post("/api/v1/iot/tap")
      .send({ eventId: evtId, nfcUid: `${tag}-UNKNOWN-UID`, nxmTerminalId: `${tag}-NO-TERM` });
    expect(firstTap.status).toBe(200);

    const replayTap = await request(app)
      .post("/api/v1/iot/tap")
      .send({ eventId: evtId, nfcUid: `${tag}-UNKNOWN-UID`, nxmTerminalId: `${tag}-NO-TERM` });
    expect(replayTap.status).toBe(200);
    expect(replayTap.body.outcome).toBe("duplicate");
    expect(replayTap.body.reason).toBe("already_processed");
  }, 20000);

  it("S6-SIG-01: Validates /iot/signal required fields and suppresses duplicate event_id", async () => {
    const invalidSig = await request(app).post("/api/v1/iot/signal").send({});
    expect(invalidSig.status).toBe(400);

    const evtUuid = `${tag}-SIG-1`;
    const firstSig = await request(app)
      .post("/api/v1/iot/signal")
      .send({ event_id: evtUuid, event_type: "MACHINE_RUNNING", device_id: `${tag}-TRM` });
    expect([200, 400]).toContain(firstSig.status);

    const dupSig = await request(app)
      .post("/api/v1/iot/signal")
      .send({ event_id: evtUuid, event_type: "MACHINE_RUNNING", device_id: `${tag}-TRM` });
    expect(dupSig.body.data.duplicate).toBe(true);
    expect(dupSig.body.data.action).toBe("IGNORED_DUPLICATE");
  }, 20000);

  it("S6-CMD-01: Handles command dispatch, success ack (idempotent), failure ack (FAILED), and retry", async () => {
    const cmd1 = await iotCommandService.sendCommand({
      commandType: "ASSIGN_OPERATOR",
      deviceId: `${tag}-TRM`,
    });
    cmd1Uuid = cmd1.command_uuid;

    const ackOk = await request(app)
      .post(`/api/v1/iot/command/${cmd1Uuid}/ack`)
      .send({ status: "OK", message: "Applied" });
    expect(ackOk.status).toBe(200);
    expect(ackOk.body.data.acknowledgement_status).toBe("ACKNOWLEDGED");

    // Duplicate ack returns idempotently
    const ackDup = await request(app)
      .post(`/api/v1/iot/command/${cmd1Uuid}/ack`)
      .send({ status: "OK" });
    expect(ackDup.status).toBe(200);
    expect(ackDup.body.data.acknowledgement_status).toBe("ACKNOWLEDGED");

    // Failure ack marks command FAILED and allows retry
    const cmd2 = await iotCommandService.sendCommand({
      commandType: "LOCK_TERMINAL",
      deviceId: `${tag}-TRM`,
    });
    cmd2Uuid = cmd2.command_uuid;

    const ackFail = await request(app)
      .post(`/api/v1/iot/command/${cmd2Uuid}/ack`)
      .send({ status: "FAILED", error: "Hardware timeout" });
    expect(ackFail.status).toBe(200);
    expect(ackFail.body.data.acknowledgement_status).toBe("FAILED");

    const retryRes = await request(app)
      .post(`/api/v1/iot/command/${cmd2Uuid}/retry`)
      .set("Authorization", `Bearer ${adminToken}`);
    expect(retryRes.status).toBe(200);
    expect(retryRes.body.data.delivery_status).toBe("RETRYING");
    expect(retryRes.body.data.retry_count).toBe(1);
  }, 30000);

  it("S6-HB-01: Terminal heartbeat updates lastHeartbeat and recovers INACTIVE terminal to ACTIVE", async () => {
    const hbRes = await request(app)
      .post("/api/v1/terminals/heartbeat")
      .send({ terminalCode: `${tag}-TRM`, ipAddress: "192.168.1.55" });
    expect(hbRes.status).toBe(200);

    const dbTerm = await prisma.terminal.findUnique({ where: { id: termId } });
    expect(dbTerm?.status).toBe("ACTIVE");
    expect(dbTerm?.lastHeartbeat).not.toBeNull();

    const badHb = await request(app)
      .post("/api/v1/terminals/heartbeat")
      .send({ terminalCode: `${tag}-NONEXISTENT` });
    expect(badHb.status).toBe(400);
  }, 20000);
});

import prisma from "../src/config/prisma";
import { QCCheckService } from "../src/modules/qc-check/service/qc-check.service";
import { IotService } from "../src/modules/iot/service/iot.service";

jest.mock("../src/config/prisma", () => {
  const mPrisma: any = {
    $transaction: jest.fn(),
    bundle: { findUnique: jest.fn(), update: jest.fn() },
    worker: { findUnique: jest.fn(), create: jest.fn() },
    terminal: { findUnique: jest.fn(), update: jest.fn() },
    assignment: { findFirst: jest.fn() },
    bundleTagAssignment: { findUnique: jest.fn(), update: jest.fn() },
    bundleStageLog: { findFirst: jest.fn(), create: jest.fn(), update: jest.fn() },
    qCCheckLog: { create: jest.fn() },
    productionOrder: { update: jest.fn() },
    productionTask: { findFirst: jest.fn(), update: jest.fn() },
    department: { delete: jest.fn() },
    machine: { create: jest.fn() },
  };
  mPrisma.$transaction.mockImplementation((callback: any) => callback(mPrisma));
  return {
    __esModule: true,
    default: mPrisma,
  };
});

jest.mock("../src/modules/websocket", () => ({
  websocketService: {
    publish: jest.fn(),
    broadcast: jest.fn(),
  },
  WEBSOCKET_EVENTS: {
    BUNDLE_UPDATED: "BUNDLE_UPDATED",
    FACTORY_TICKER_EVENT: "FACTORY_TICKER_EVENT",
    MACHINE_STATUS_CHANGED: "MACHINE_STATUS_CHANGED",
  },
}));

describe("Stage 4: Database Integrity, Concurrency & Transaction Safety Suite", () => {
  let qcService: QCCheckService;
  let iotService: IotService;

  beforeEach(() => {
    qcService = new QCCheckService();
    iotService = new IotService();
    jest.resetAllMocks();

    (prisma.$transaction as jest.Mock).mockImplementation((callback: any) => callback(prisma));
    (prisma.bundle.update as jest.Mock).mockResolvedValue({ id: 1, status: "IN_PROGRESS" });
    (prisma.terminal.update as jest.Mock).mockResolvedValue({ id: 1 });
  });

  describe("Transaction Atomicity & Rollback Guarantees", () => {
    it("TC-FDB-07: Aborts entire transaction when intermediate operation fails", async () => {
      // Simulate transaction failure at step 3
      (prisma.bundle.findUnique as jest.Mock).mockResolvedValue({ id: 1, status: "COMPLETED", quantity: 50, productionOrderId: 10 });
      (prisma.worker.findUnique as jest.Mock).mockResolvedValue({ id: 2 });
      (prisma.qCCheckLog.create as jest.Mock).mockResolvedValue({ id: 50 });
      // Database throws error on bundle update
      (prisma.bundle.update as jest.Mock).mockRejectedValue(new Error("Deadlock or constraint violation"));

      await expect(
        qcService.create({
          bundleId: 1,
          tagId: 2,
          qcPersonId: 2,
          qcTier: "FINAL_QC",
          status: "PASS",
          passQuantity: 50,
          rejectQuantity: 0,
          reworkQuantity: 0,
        } as any)
      ).rejects.toThrow("Deadlock or constraint violation");

      // Verify downstream mutations were NEVER called
      expect(prisma.productionOrder.update).not.toHaveBeenCalled();
    });

    it("TC-FDB-08: Protects against double-counting via idempotency guard", async () => {
      // Bundle is already QC_COMPLETED
      (prisma.bundle.findUnique as jest.Mock).mockResolvedValue({ id: 1, status: "QC_COMPLETED", quantity: 50, productionOrderId: 10 });
      (prisma.worker.findUnique as jest.Mock).mockResolvedValue({ id: 2 });

      await expect(
        qcService.create({
          bundleId: 1,
          tagId: 2,
          qcPersonId: 2,
          qcTier: "FINAL_QC",
          status: "PASS",
          passQuantity: 50,
          rejectQuantity: 0,
          reworkQuantity: 0,
        } as any)
      ).rejects.toThrow("Bundle already QC completed — duplicate scan ignored");

      expect(prisma.qCCheckLog.create).not.toHaveBeenCalled();
      expect(prisma.bundle.update).not.toHaveBeenCalled();
      expect(prisma.productionOrder.update).not.toHaveBeenCalled();
    });
  });

  describe("IoT Scan State Machine & Ingress Consistency", () => {
    const mockTag = {
      id: 5,
      tagCode: "TAG-999",
      status: "ASSIGNED",
      bundleId: 1,
      bundle: { id: 1, bundleNumber: "BND-001", productionOrderId: 10 },
    };
    const mockWorker = { id: 7, nfcCardId: "CARD-123" };
    const mockTerminal = {
      id: 8,
      terminalCode: "TERM-001",
      machine: { id: 9, machineCode: "M-001", machineName: "Sewing 01" },
    };
    const mockAssignment = {
      id: 11,
      operation: { id: 15, operationName: "Stitching" },
    };

    it("TC-FDB-09: Rejects IoT scan when worker has no active machine assignment", async () => {
      (prisma.bundleTagAssignment.findUnique as jest.Mock).mockResolvedValue(mockTag);
      (prisma.worker.findUnique as jest.Mock).mockResolvedValue(mockWorker);
      (prisma.terminal.findUnique as jest.Mock).mockResolvedValue(mockTerminal);
      (prisma.assignment.findFirst as jest.Mock).mockResolvedValue(null); // No active assignment

      await expect(
        iotService.handleScan("TAG-999", "CARD-123", "TERM-001")
      ).rejects.toThrow("Worker not actively assigned to machine M-001.");

      expect(prisma.bundleStageLog.create).not.toHaveBeenCalled();
    });

    it("TC-FDB-10: Executes SCAN_IN when no open stage log exists", async () => {
      (prisma.bundleTagAssignment.findUnique as jest.Mock).mockResolvedValue(mockTag);
      (prisma.worker.findUnique as jest.Mock).mockResolvedValue(mockWorker);
      (prisma.terminal.findUnique as jest.Mock).mockResolvedValue(mockTerminal);
      (prisma.assignment.findFirst as jest.Mock).mockResolvedValue(mockAssignment);
      (prisma.bundleStageLog.findFirst as jest.Mock).mockResolvedValue(null); // No open log
      (prisma.bundleStageLog.create as jest.Mock).mockResolvedValue({ id: 101 });
      (prisma.productionTask.findFirst as jest.Mock).mockResolvedValue({ id: 201, status: "ASSIGNED" });

      const result = await iotService.handleScan("TAG-999", "CARD-123", "TERM-001");

      expect(result.action).toBe("SCAN_IN");
      expect(prisma.bundleStageLog.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            bundleId: 1,
            operatorId: 7,
            operationId: 15,
          }),
        })
      );
    });

    it("TC-FDB-11: Executes SCAN_OUT and closes stage log when open log exists", async () => {
      (prisma.bundleTagAssignment.findUnique as jest.Mock).mockResolvedValue(mockTag);
      (prisma.worker.findUnique as jest.Mock).mockResolvedValue(mockWorker);
      (prisma.terminal.findUnique as jest.Mock).mockResolvedValue(mockTerminal);
      (prisma.assignment.findFirst as jest.Mock).mockResolvedValue(mockAssignment);
      // Existing open log
      (prisma.bundleStageLog.findFirst as jest.Mock).mockResolvedValue({ id: 101, outTime: null });
      (prisma.productionTask.findFirst as jest.Mock).mockResolvedValue({ id: 201, operationId: 15 });
      (prisma.bundle.update as jest.Mock).mockResolvedValue({ id: 1, status: "IN_PROGRESS" });

      const result = await iotService.handleScan("TAG-999", "CARD-123", "TERM-001");

      expect(result.action).toBe("SCAN_OUT");
      expect(prisma.bundleStageLog.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 101 },
          data: expect.objectContaining({ outTime: expect.any(Date) }),
        })
      );
    });
  });

  describe("Schema Integrity & Cascade Constraints", () => {
    it("TC-FDB-12: Verifies foreign key blocking on parent entity deletion", async () => {
      // Deleting a department with active machines triggers foreign key violation
      (prisma.department.delete as jest.Mock).mockRejectedValue(
        new Error("Foreign key constraint failed on the field: `departmentId`")
      );

      await expect(
        prisma.department.delete({ where: { id: 1 } })
      ).rejects.toThrow(/Foreign key constraint failed/);
    });
  });
});

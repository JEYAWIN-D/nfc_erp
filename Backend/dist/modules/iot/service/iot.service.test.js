"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const iot_service_1 = require("./iot.service");
const prisma_1 = __importDefault(require("../../../config/prisma"));
jest.mock('../../../config/prisma', () => ({
    __esModule: true,
    default: {
        $transaction: jest.fn((callback) => callback(prisma_1.default)),
        bundleTagAssignment: { findUnique: jest.fn() },
        worker: { findUnique: jest.fn() },
        terminal: { findUnique: jest.fn(), update: jest.fn() },
        assignment: { findFirst: jest.fn() },
        bundleStageLog: { findFirst: jest.fn(), update: jest.fn(), create: jest.fn() },
        productionTask: { findFirst: jest.fn(), update: jest.fn() },
        bundle: { update: jest.fn() },
    },
}));
describe('IotService', () => {
    let iotService;
    beforeEach(() => {
        iotService = new iot_service_1.IotService();
        jest.clearAllMocks();
    });
    describe('handleScan', () => {
        const mockTagCode = 'TAG-123';
        const mockWorkerCardId = 'W-456';
        const mockTerminalCode = 'T-789';
        const baseTag = { id: 1, status: 'ASSIGNED', bundleId: 10, bundle: { id: 10, productionOrderId: 20 } };
        const baseWorker = { id: 2, nfcCardId: mockWorkerCardId };
        const baseTerminal = { id: 3, machine: { id: 4, machineCode: 'M-1' } };
        const baseAssignment = { machineId: 4, workerId: 2, status: 'ACTIVE', operation: { id: 5, displayOrder: 1 } };
        it('should throw an error if tag is invalid', async () => {
            prisma_1.default.bundleTagAssignment.findUnique.mockResolvedValue(null);
            await expect(iotService.handleScan(mockTagCode, mockWorkerCardId, mockTerminalCode))
                .rejects.toThrow("Invalid tag or tag not assigned to an active bundle.");
        });
        it('should perform Scan In (create new log) if no open log exists', async () => {
            prisma_1.default.bundleTagAssignment.findUnique.mockResolvedValue(baseTag);
            prisma_1.default.worker.findUnique.mockResolvedValue(baseWorker);
            prisma_1.default.terminal.findUnique.mockResolvedValue(baseTerminal);
            prisma_1.default.assignment.findFirst.mockResolvedValue(baseAssignment);
            // No open log
            prisma_1.default.bundleStageLog.findFirst.mockResolvedValue(null);
            const createdLog = { id: 100 };
            prisma_1.default.bundleStageLog.create.mockResolvedValue(createdLog);
            const result = await iotService.handleScan(mockTagCode, mockWorkerCardId, mockTerminalCode);
            expect(prisma_1.default.bundleStageLog.create).toHaveBeenCalledWith({
                data: expect.objectContaining({
                    bundleId: baseTag.bundle.id,
                    tagId: baseTag.id,
                    operationId: baseAssignment.operation.id,
                    operatorId: baseWorker.id,
                    inTime: expect.any(Date)
                })
            });
            expect(result).toMatchObject({ action: "SCAN_IN" });
        });
        it('should perform Scan Out and mark IN_PROGRESS if an open log exists (not final op)', async () => {
            prisma_1.default.bundleTagAssignment.findUnique.mockResolvedValue(baseTag);
            prisma_1.default.worker.findUnique.mockResolvedValue(baseWorker);
            prisma_1.default.terminal.findUnique.mockResolvedValue(baseTerminal);
            prisma_1.default.assignment.findFirst.mockResolvedValue(baseAssignment);
            const openLog = { id: 100 };
            prisma_1.default.bundleStageLog.findFirst.mockResolvedValue(openLog);
            // Not the final operation (max order is 2, current is 1)
            prisma_1.default.productionTask.findFirst.mockResolvedValue({ operationId: 99 });
            prisma_1.default.bundleStageLog.update.mockResolvedValue({ id: 100, outTime: new Date() });
            prisma_1.default.bundle.update.mockResolvedValue({});
            const result = await iotService.handleScan(mockTagCode, mockWorkerCardId, mockTerminalCode);
            expect(prisma_1.default.bundleStageLog.update).toHaveBeenCalledWith({
                where: { id: openLog.id },
                data: { outTime: expect.any(Date) }
            });
            expect(prisma_1.default.bundle.update).toHaveBeenCalledWith({
                where: { id: baseTag.bundle.id },
                data: { status: "IN_PROGRESS" }
            });
            expect(result).toMatchObject({ action: "SCAN_OUT" });
        });
        it('should perform Scan Out and mark COMPLETED if an open log exists (final op)', async () => {
            prisma_1.default.bundleTagAssignment.findUnique.mockResolvedValue(baseTag);
            prisma_1.default.worker.findUnique.mockResolvedValue(baseWorker);
            prisma_1.default.terminal.findUnique.mockResolvedValue(baseTerminal);
            prisma_1.default.assignment.findFirst.mockResolvedValue(baseAssignment);
            const openLog = { id: 100 };
            prisma_1.default.bundleStageLog.findFirst.mockResolvedValue(openLog);
            // Final operation match
            prisma_1.default.productionTask.findFirst.mockResolvedValue({ operationId: baseAssignment.operation.id });
            prisma_1.default.bundleStageLog.update.mockResolvedValue({ id: 100, outTime: new Date() });
            prisma_1.default.bundle.update.mockResolvedValue({});
            const result = await iotService.handleScan(mockTagCode, mockWorkerCardId, mockTerminalCode);
            expect(prisma_1.default.bundle.update).toHaveBeenCalledWith({
                where: { id: baseTag.bundle.id },
                data: { status: "COMPLETED" }
            });
            expect(result).toMatchObject({ action: "SCAN_OUT" });
        });
    });
});

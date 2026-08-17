"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DashboardRepository = void 0;
const prisma_1 = __importDefault(require("../../../config/prisma"));
// Simple in-memory TTL cache to avoid hammering the remote DB on every render
const cache = new Map();
function getCache(key) {
    const entry = cache.get(key);
    if (entry && entry.expiresAt > Date.now())
        return entry.data;
    return null;
}
function setCache(key, data, ttlMs) {
    cache.set(key, { data, expiresAt: Date.now() + ttlMs });
}
class DashboardRepository {
    getStartOfToday() {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        return today;
    }
    async getOverviewData() {
        const cached = getCache('overview');
        if (cached)
            return cached;
        const startOfToday = this.getStartOfToday();
        const fiveMinsAgo = new Date(Date.now() - 5 * 60 * 1000);
        // 1. Get all attendances today to determine truly present workers
        const todaysAttendances = await prisma_1.default.attendance.findMany({
            where: { tapTime: { gte: startOfToday } },
            orderBy: { tapTime: 'desc' },
            select: { workerId: true, attendanceType: true }
        });
        const latestTapByWorker = new Map();
        for (const a of todaysAttendances) {
            if (!latestTapByWorker.has(a.workerId)) {
                latestTapByWorker.set(a.workerId, a.attendanceType);
            }
        }
        const presentWorkerIds = Array.from(latestTapByWorker.entries())
            .filter(([_, type]) => type === 'IN')
            .map(([id, _]) => id);
        // 2. Query the rest of the metrics
        const [totalWorkers, activeWorkersCount, activeAssignments, totalMachines, offlineTerminals, productionOrders, todaysTransactions, bundlesGrouped, qcAggregate] = await prisma_1.default.$transaction([
            // Worker summary metrics
            prisma_1.default.worker.count({ where: { status: 'ACTIVE' } }),
            prisma_1.default.assignment.count({
                where: {
                    status: 'ACTIVE',
                    workerId: { in: presentWorkerIds }
                }
            }),
            // Shared active metrics (running machines = active assignments)
            prisma_1.default.assignment.count({ where: { status: 'ACTIVE' } }),
            // Machine summary metrics
            prisma_1.default.machine.count({ where: { status: 'ACTIVE' } }),
            prisma_1.default.terminal.count({
                where: {
                    OR: [
                        { lastHeartbeat: null },
                        { lastHeartbeat: { lt: fiveMinsAgo } }
                    ]
                }
            }),
            // Production summary metrics
            prisma_1.default.productionOrder.findMany({
                where: { status: { in: ['PLANNED', 'IN_PROGRESS'] } }
            }),
            prisma_1.default.bundleStageLog.count({
                where: { outTime: { gte: startOfToday } }
            }),
            // Bundle summary metrics
            prisma_1.default.bundle.groupBy({
                by: ['status'],
                _count: { id: true },
                orderBy: { status: 'asc' }
            }),
            // QC summary metrics
            prisma_1.default.qCCheckLog.groupBy({
                by: ['status'],
                _count: { id: true },
                where: { checkedAt: { gte: startOfToday } },
                orderBy: { status: 'asc' }
            })
        ]);
        const result = {
            totalWorkers,
            presentWorkersCount: presentWorkerIds.length,
            activeWorkersCount,
            activeAssignments,
            totalMachines,
            offlineTerminals,
            productionOrders,
            todaysCompletedQuantity: todaysTransactions,
            bundlesGrouped,
            qcAggregate
        };
        setCache('overview', result, 10_000); // 10-second TTL
        return result;
    }
    async getMachinesWithLiveContext() {
        const cached = getCache('live-floor');
        if (cached)
            return cached;
        const result = await prisma_1.default.machine.findMany({
            where: { status: 'ACTIVE' },
            include: {
                terminal: true,
                assignments: {
                    where: { status: 'ACTIVE' },
                    include: {
                        worker: {
                            include: {
                                attendances: {
                                    where: { tapTime: { gte: this.getStartOfToday() } },
                                    orderBy: { tapTime: 'desc' },
                                    take: 1
                                }
                            }
                        },
                        operation: true,
                        shift: true
                    }
                },
                bundles: {
                    where: { status: 'IN_PROGRESS' },
                    orderBy: { updatedAt: 'desc' },
                    take: 1
                }
            },
            orderBy: { machineCode: 'asc' }
        });
        setCache('live-floor', result, 8_000); // 8-second TTL
        return result;
    }
    async getAttendanceSummary() {
        const startOfToday = this.getStartOfToday();
        return prisma_1.default.attendance.findMany({
            where: { tapTime: { gte: startOfToday } },
            include: {
                worker: true,
                shift: true,
                machine: true
            },
            orderBy: { tapTime: 'desc' }
        });
    }
    async getExtendedData() {
        const startOfToday = this.getStartOfToday();
        const fiveMinsAgo = new Date(Date.now() - 5 * 60 * 1000);
        const [terminals, workers, productionOrders, departments, shifts, qcLogs, quarantineLogs] = await Promise.all([
            prisma_1.default.terminal.findMany({
                orderBy: { terminalCode: 'asc' }
            }),
            prisma_1.default.worker.findMany({
                where: { status: 'ACTIVE' },
                take: 10
            }),
            prisma_1.default.productionOrder.findMany({
                where: { status: { in: ['PLANNED', 'IN_PROGRESS'] } },
                take: 5
            }),
            prisma_1.default.department.findMany({
                include: {
                    machines: {
                        where: { status: 'ACTIVE' },
                        include: { terminal: true, assignments: { where: { status: 'ACTIVE' } } }
                    }
                }
            }),
            prisma_1.default.shift.findMany({
                where: { status: 'ACTIVE' }
            }),
            prisma_1.default.qCCheckLog.findMany({
                where: { checkedAt: { gte: startOfToday } },
                select: { status: true, defectNotes: true }
            }),
            prisma_1.default.qCCheckLog.findMany({
                where: { status: 'FAIL' },
                include: { bundle: true, operation: true },
                take: 5,
                orderBy: { checkedAt: 'desc' }
            })
        ]);
        return {
            terminals,
            workers,
            productionOrders,
            departments,
            shifts,
            qcLogs,
            quarantineLogs,
            fiveMinsAgo
        };
    }
}
exports.DashboardRepository = DashboardRepository;

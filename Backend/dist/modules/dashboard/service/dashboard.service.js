"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.dashboardService = exports.DashboardService = void 0;
const prisma_1 = __importDefault(require("../../../config/prisma"));
const dashboard_repository_1 = require("../repository/dashboard.repository");
class DashboardService {
    repository;
    constructor() {
        this.repository = new dashboard_repository_1.DashboardRepository();
    }
    async getOverview() {
        const data = await this.repository.getOverviewData();
        // Fundamental ERP Rule: No active order = entire factory is strictly IDLE!
        const hasRunningOrder = data.productionOrders.some((o) => o.status === 'RUNNING' || o.status === 'IN_PROGRESS');
        const effectiveActiveAssignments = hasRunningOrder ? data.activeAssignments : 0;
        // Map Workers Summary: if no running order, all workers are idle
        const activeWorkers = hasRunningOrder ? Math.min(effectiveActiveAssignments, data.presentWorkersCount) : 0;
        const absentWorkers = data.totalWorkers - data.presentWorkersCount;
        const idleWorkers = data.presentWorkersCount - activeWorkers;
        const workers = {
            total: data.totalWorkers,
            present: data.presentWorkersCount,
            absent: absentWorkers,
            active: activeWorkers,
            idle: idleWorkers > 0 ? idleWorkers : 0
        };
        // Map Machines Summary: if no running order, running machines is strictly 0
        const idleMachines = data.totalMachines - effectiveActiveAssignments - data.offlineTerminals;
        const machines = {
            total: data.totalMachines,
            running: effectiveActiveAssignments,
            idle: idleMachines > 0 ? idleMachines : 0,
            offline: data.offlineTerminals
        };
        // Map Production Summary: only active orders contribute to current planned/pending pcs
        const plannedProduction = hasRunningOrder
            ? data.productionOrders.reduce((sum, order) => sum + (order.plannedQuantity || 0), 0)
            : 0;
        const completedTotal = hasRunningOrder
            ? data.productionOrders.reduce((sum, order) => sum + (order.completedQuantity || 0), 0)
            : 0;
        const pendingProduction = plannedProduction - completedTotal;
        const efficiency = plannedProduction > 0
            ? Number(((completedTotal / plannedProduction) * 100).toFixed(1))
            : 0;
        const production = {
            planned: plannedProduction,
            completed: completedTotal,
            pending: pendingProduction > 0 ? pendingProduction : 0,
            efficiency
        };
        // Map Bundles Summary: if no running order, inProgress bundles is strictly 0
        let created = 0, inProgress = 0, completedBundles = 0, qcPending = 0;
        if (hasRunningOrder) {
            data.bundlesGrouped.forEach((b) => {
                if (b.status === 'CREATED' || b.status === 'WAITING')
                    created += b._count.id;
                if (b.status === 'IN_PROGRESS')
                    inProgress += b._count.id;
                if (b.status === 'COMPLETED')
                    completedBundles += b._count.id;
            });
        }
        const bundles = {
            created,
            inProgress,
            completed: completedBundles,
            qcPending: 0
        };
        // Map QC Summary
        const qc = {
            pass: hasRunningOrder ? (data.qcAggregate._sum.passQuantity || 0) : 0,
            reject: hasRunningOrder ? (data.qcAggregate._sum.rejectQuantity || 0) : 0,
            rework: hasRunningOrder ? (data.qcAggregate._sum.reworkQuantity || 0) : 0
        };
        return {
            workers,
            machines,
            production,
            bundles,
            qc
        };
    }
    // The individual summary methods just extract parts of the overview data
    // for the specific endpoints.
    async getWorkersSummary() {
        const overview = await this.getOverview();
        return overview.workers;
    }
    async getMachinesSummary() {
        const overview = await this.getOverview();
        return overview.machines;
    }
    async getProductionSummary() {
        const overview = await this.getOverview();
        return overview.production;
    }
    async getBundleSummary() {
        const overview = await this.getOverview();
        return overview.bundles;
    }
    async getQCSummary() {
        const overview = await this.getOverview();
        return overview.qc;
    }
    async getLiveFloor() {
        const runningOrdersCount = await prisma_1.default.productionOrder.count({
            where: { status: { in: ['RUNNING', 'IN_PROGRESS'] } }
        });
        const hasRunningOrder = runningOrdersCount > 0;
        const machines = await this.repository.getMachinesWithLiveContext();
        const fiveMinsAgo = new Date(Date.now() - 5 * 60 * 1000);
        return machines.map((machine) => {
            const activeAssignment = hasRunningOrder ? machine.assignments[0] : null;
            const activeBundle = hasRunningOrder ? machine.bundles[0] : null;
            const isOnline = machine.terminal?.lastHeartbeat && machine.terminal.lastHeartbeat >= fiveMinsAgo;
            let machineStatus = "OFFLINE";
            if (isOnline) {
                machineStatus = (hasRunningOrder && activeAssignment) ? "RUNNING" : "IDLE";
            }
            const worker = activeAssignment?.worker;
            const latestAttendance = worker?.attendances?.[0];
            return {
                machineCode: machine.machineCode,
                machineName: machine.machineName,
                workerName: (hasRunningOrder && worker) ? `${worker.firstName} ${worker.lastName}` : null,
                employeeCode: (hasRunningOrder && worker) ? worker.employeeCode : null,
                operation: (hasRunningOrder && activeAssignment) ? activeAssignment.operation.operationName : null,
                shift: (hasRunningOrder && activeAssignment) ? activeAssignment.shift.shiftName : null,
                bundle: (hasRunningOrder && activeBundle) ? activeBundle.bundleNumber : null,
                terminalStatus: isOnline ? "ONLINE" : "OFFLINE",
                attendance: (hasRunningOrder && latestAttendance) ? (latestAttendance.attendanceType === 'IN' ? 'IN' : 'OUT') : null,
                machineStatus: machineStatus
            };
        });
    }
    async getAttendanceSummary() {
        return this.repository.getAttendanceSummary();
    }
    async getExtendedFeatures() {
        return {
            leaderboard: [],
            idleAlerts: [],
            diagnostics: [],
            floorMiniMap: { rooms: [] },
            etaEstimator: [],
            shiftComparison: [],
            topDefects: [],
            quarantineAlerts: []
        };
    }
}
exports.DashboardService = DashboardService;
exports.dashboardService = new DashboardService();

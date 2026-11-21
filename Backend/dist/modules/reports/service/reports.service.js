"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.reportsService = exports.ReportsService = void 0;
const reports_repository_1 = require("../repository/reports.repository");
const dashboard_service_1 = require("../../dashboard/service/dashboard.service");
class ReportsService {
    repository;
    constructor() {
        this.repository = new reports_repository_1.ReportsRepository();
    }
    async getAttendanceAnalytics(params) {
        const rawData = await this.repository.getAttendanceReport(params);
        // Process analytics like total in/out, late arrivals (assuming shift start time check later), etc.
        const summary = {
            totalRecords: rawData.length,
            clockInCount: rawData.filter(r => r.attendanceType === 'IN').length,
            clockOutCount: rawData.filter(r => r.attendanceType === 'OUT').length,
        };
        return {
            summary,
            data: rawData
        };
    }
    async getProductionAnalytics(params) {
        const orders = await this.repository.getProductionReport(params);
        const summary = {
            totalOrders: orders.length,
            totalPlanned: orders.reduce((acc, o) => acc + o.plannedQuantity, 0),
            totalCompleted: orders.reduce((acc, o) => acc + o.completedQuantity, 0),
            overallEfficiency: 0
        };
        if (summary.totalPlanned > 0) {
            summary.overallEfficiency = Number(((summary.totalCompleted / summary.totalPlanned) * 100).toFixed(1));
        }
        return {
            summary,
            data: orders
        };
    }
    async getWorkerAnalytics(params) {
        const workerGroups = await this.repository.getWorkerReport(params);
        // Enhance with worker details
        const workerIds = workerGroups.map(w => w.operatorId).filter(id => id !== null);
        const details = await this.repository.getWorkerDetails(workerIds);
        const workerMap = new Map(details.map(w => [w.id, w]));
        const enrichedData = workerGroups.map((g) => ({
            workerId: g.operatorId,
            workerName: g.operatorId ? `${workerMap.get(g.operatorId)?.firstName || ''} ${workerMap.get(g.operatorId)?.lastName || ''}` : 'Unknown',
            department: g.operatorId ? workerMap.get(g.operatorId)?.department?.name || 'N/A' : 'N/A',
            totalProduced: g._sum.quantity || 0,
            transactionsCount: g._count.id
        }));
        return {
            data: enrichedData
        };
    }
    async getMachineAnalytics(params) {
        const machineGroups = await this.repository.getMachineReport(params);
        const machineIds = machineGroups.map((m) => m.machineId).filter((id) => id !== null);
        const details = await this.repository.getMachineDetails(machineIds);
        const machineMap = new Map(details.map(m => [m.id, m]));
        const enrichedData = machineGroups.map((g) => ({
            machineId: g.machineId,
            machineCode: g.machineId ? machineMap.get(g.machineId)?.machineCode || 'Unknown' : 'Unknown',
            machineName: g.machineId ? machineMap.get(g.machineId)?.machineName || 'Unknown' : 'Unknown',
            totalProduced: g._sum?.quantity || 0,
            transactionsCount: g._count?.id || 0
        }));
        return {
            data: enrichedData
        };
    }
    async getQCAnalytics(params) {
        const qcRecords = await this.repository.getQCReport(params);
        const summary = {
            totalInspections: qcRecords.length,
            totalPass: qcRecords.reduce((acc, q) => acc + (q.status === 'PASS' ? q.bundle.quantity : 0), 0),
            totalReject: qcRecords.reduce((acc, q) => acc + (q.status === 'FAIL' ? q.bundle.quantity : 0), 0),
            totalRework: qcRecords.reduce((acc, q) => acc + (q.status === 'REWORK' ? q.bundle.quantity : 0), 0),
            defectRate: 0
        };
        const totalProcessed = summary.totalPass + summary.totalReject + summary.totalRework;
        if (totalProcessed > 0) {
            summary.defectRate = Number((((summary.totalReject + summary.totalRework) / totalProcessed) * 100).toFixed(1));
        }
        return {
            summary,
            data: qcRecords
        };
    }
    async getBundleAnalytics(params) {
        const bundles = await this.repository.getBundleReport(params);
        return {
            data: bundles
        };
    }
    async getDashboardAnalytics() {
        // Reuse the highly optimized dashboard service from Phase 3/4
        return dashboard_service_1.dashboardService.getOverview();
    }
    async getProjectWiseAnalytics(params) {
        const orders = await this.repository.getProjectWiseReport(params);
        let grandTotalPlanned = 0;
        let grandTotalCompleted = 0;
        let grandTotalDefects = 0;
        let grandTotalInspected = 0;
        const formattedProjects = orders.map((order) => {
            grandTotalPlanned += order.plannedQuantity || 0;
            grandTotalCompleted += order.completedQuantity || 0;
            // QC calculations
            let totalChecked = 0;
            let totalPassed = 0;
            let totalDefects = 0;
            let totalRework = 0;
            (order.qcInspectionSessions || []).forEach((s) => {
                totalChecked += s.totalChecked || 0;
                totalPassed += s.verifiedQty || 0;
                totalDefects += s.defectiveQty || 0;
                totalRework += s.reworkQty || 0;
            });
            grandTotalInspected += totalChecked;
            grandTotalDefects += totalDefects;
            const defectRate = totalChecked > 0 ? Number(((totalDefects / totalChecked) * 100).toFixed(1)) : 0;
            const passRate = totalChecked > 0 ? Number(((totalPassed / totalChecked) * 100).toFixed(1)) : 100;
            const completionRate = order.plannedQuantity > 0 ? Number(((order.completedQuantity / order.plannedQuantity) * 100).toFixed(1)) : 0;
            // Severity counts
            const severityCounts = { MINOR: 0, MAJOR: 0, CRITICAL: 0 };
            (order.qcDefectRecords || []).forEach((d) => {
                const sev = d.severity?.toUpperCase() || "MINOR";
                severityCounts[sev] = (severityCounts[sev] || 0) + 1;
            });
            // Shift distribution
            const shiftMap = new Map();
            (order.productionTasks || []).forEach((t) => {
                if (t.shift) {
                    const sId = t.shift.id;
                    if (!shiftMap.has(sId)) {
                        shiftMap.set(sId, {
                            id: sId,
                            name: t.shift.shiftName || `Shift ${sId}`,
                            plannedUnits: 0,
                            workers: new Set(),
                            machines: new Set()
                        });
                    }
                    const sItem = shiftMap.get(sId);
                    sItem.plannedUnits += t.targetQuantity || 0;
                    if (t.workerId)
                        sItem.workers.add(t.workerId);
                    if (t.machineId)
                        sItem.machines.add(t.machineId);
                }
            });
            const shiftBreakdown = Array.from(shiftMap.values()).map(s => ({
                shiftId: s.id,
                shiftName: s.name,
                plannedUnits: s.plannedUnits,
                workerCount: s.workers.size,
                machineCount: s.machines.size
            }));
            // Operations breakdown
            const operationsBreakdown = (order.productionTasks || []).map((t) => ({
                id: t.id,
                sequence: t.sequenceOrder,
                operationName: t.operation?.name || "Operation",
                smv: t.operation?.smv || 1,
                targetQuantity: t.targetQuantity || 0,
                machineCode: t.machine?.machineCode || "Unassigned",
                workerName: t.worker ? `${t.worker.firstName} ${t.worker.lastName}` : "Unassigned",
                shiftName: t.shift?.shiftName || "Default",
                status: t.status
            }));
            return {
                id: order.id,
                orderNumber: order.orderNumber,
                buyerName: order.buyerName,
                styleNumber: order.styleNumber,
                styleName: order.styleName,
                color: order.color,
                size: order.size,
                plannedQuantity: order.plannedQuantity,
                completedQuantity: order.completedQuantity,
                remainingQuantity: Math.max(0, order.plannedQuantity - order.completedQuantity),
                completionRate,
                priority: order.priority,
                status: order.status,
                plannedStartDate: order.plannedStartDate,
                plannedEndDate: order.plannedEndDate,
                createdAt: order.createdAt,
                bundlesCount: order.bundles?.length || 0,
                qcStats: {
                    totalChecked,
                    totalPassed,
                    totalDefects,
                    totalRework,
                    defectRate,
                    passRate,
                    severityCounts
                },
                shiftBreakdown,
                operationsBreakdown,
                downtimesCount: order.shiftDowntimes?.length || 0
            };
        });
        return {
            summary: {
                totalOrders: orders.length,
                totalPlannedQuantity: grandTotalPlanned,
                totalCompletedQuantity: grandTotalCompleted,
                totalRemainingQuantity: Math.max(0, grandTotalPlanned - grandTotalCompleted),
                overallCompletionRate: grandTotalPlanned > 0 ? Number(((grandTotalCompleted / grandTotalPlanned) * 100).toFixed(1)) : 0,
                totalInspected: grandTotalInspected,
                totalDefects: grandTotalDefects,
                overallDefectRate: grandTotalInspected > 0 ? Number(((grandTotalDefects / grandTotalInspected) * 100).toFixed(1)) : 0,
            },
            data: formattedProjects
        };
    }
}
exports.ReportsService = ReportsService;
exports.reportsService = new ReportsService();

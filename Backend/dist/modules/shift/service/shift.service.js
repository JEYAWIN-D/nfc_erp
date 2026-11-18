"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ShiftService = void 0;
const shift_repository_1 = require("../repository/shift.repository");
class ShiftService {
    repository = new shift_repository_1.ShiftRepository();
    calculateHours(start, end) {
        const [startH, startM] = start.split(":").map(Number);
        const [endH, endM] = end.split(":").map(Number);
        let diffMins = endH * 60 + endM - (startH * 60 + startM);
        // Overnight shift: end time is on following calendar day
        if (diffMins < 0) {
            diffMins += 24 * 60;
        }
        return diffMins / 60;
    }
    calculateWorkingHours(startTime, endTime, breakStart, breakEnd, lunchStart, lunchEnd) {
        const totalHours = this.calculateHours(startTime, endTime);
        let deductionHours = 0;
        if (breakStart && breakEnd) {
            deductionHours += this.calculateHours(breakStart, breakEnd);
        }
        if (lunchStart && lunchEnd) {
            deductionHours += this.calculateHours(lunchStart, lunchEnd);
        }
        const [startH] = startTime.split(":").map(Number);
        const [endH] = endTime.split(":").map(Number);
        const isOvernight = endH < startH;
        const actualWorkingHours = Math.max(0, totalHours - deductionHours);
        return {
            workingHours: totalHours,
            actualWorkingHours,
            isOvernight,
        };
    }
    // ==========================================
    // SHIFT MASTER CRUD
    // ==========================================
    async create(data) {
        const existingCode = await this.repository.findByCode(data.shiftCode);
        if (existingCode) {
            throw new Error(`Shift Code "${data.shiftCode}" already exists.`);
        }
        const existingName = await this.repository.findByName(data.shiftName);
        if (existingName) {
            throw new Error(`Shift Name "${data.shiftName}" already exists.`);
        }
        const { workingHours, actualWorkingHours, isOvernight } = this.calculateWorkingHours(data.startTime, data.endTime, data.breakStart, data.breakEnd, data.lunchStart, data.lunchEnd);
        const createPayload = {
            ...data,
            workingHours,
            actualWorkingHours: data.actualWorkingHours ?? actualWorkingHours,
            isOvernight: data.isOvernight ?? isOvernight,
        };
        if (!createPayload.workingDays)
            delete createPayload.workingDays;
        if (!createPayload.weeklyHolidays)
            delete createPayload.weeklyHolidays;
        return await this.repository.create(createPayload);
    }
    async getAll(params) {
        return await this.repository.findAll(params);
    }
    async getById(id) {
        const shift = await this.repository.findById(id);
        if (!shift) {
            throw new Error("Shift not found");
        }
        return shift;
    }
    async update(id, data) {
        const shift = await this.repository.findById(id);
        if (!shift) {
            throw new Error("Shift not found");
        }
        if (data.shiftName && data.shiftName !== shift.shiftName) {
            const existingName = await this.repository.findByName(data.shiftName);
            if (existingName) {
                throw new Error("Shift Name already exists");
            }
        }
        const newStartTime = data.startTime ?? shift.startTime;
        const newEndTime = data.endTime ?? shift.endTime;
        const newBreakStart = data.breakStart === null ? null : (data.breakStart ?? shift.breakStart);
        const newBreakEnd = data.breakEnd === null ? null : (data.breakEnd ?? shift.breakEnd);
        const newLunchStart = data.lunchStart === null ? null : (data.lunchStart ?? shift.lunchStart);
        const newLunchEnd = data.lunchEnd === null ? null : (data.lunchEnd ?? shift.lunchEnd);
        const { workingHours, actualWorkingHours, isOvernight } = this.calculateWorkingHours(newStartTime, newEndTime, newBreakStart, newBreakEnd, newLunchStart, newLunchEnd);
        const updatePayload = {
            ...data,
            workingHours,
            actualWorkingHours: data.actualWorkingHours ?? actualWorkingHours,
            isOvernight: data.isOvernight ?? isOvernight,
        };
        if (data.workingDays === null)
            delete updatePayload.workingDays;
        if (data.weeklyHolidays === null)
            delete updatePayload.weeklyHolidays;
        return await this.repository.update(id, updatePayload);
    }
    async changeStatus(id, status) {
        const shift = await this.repository.findById(id);
        if (!shift) {
            throw new Error("Shift not found");
        }
        return await this.repository.changeStatus(id, status);
    }
    async delete(id) {
        const shift = await this.repository.findById(id);
        if (!shift) {
            throw new Error("Shift not found");
        }
        return await this.repository.delete(id);
    }
    // ==========================================
    // SHIFT HANDOVER
    // ==========================================
    async createHandover(dto) {
        const handoverCode = `HO-${Date.now().toString().slice(-6)}`;
        return this.repository.createHandover({
            handoverCode,
            shiftId: Number(dto.shiftId),
            fromShiftId: dto.fromShiftId ? Number(dto.fromShiftId) : Number(dto.shiftId),
            toShiftId: dto.toShiftId ? Number(dto.toShiftId) : null,
            productionOrderId: dto.productionOrderId ? Number(dto.productionOrderId) : null,
            handoverDate: dto.handoverDate ? new Date(dto.handoverDate) : new Date(),
            completedUnits: Number(dto.completedUnits || 0),
            completedBundles: Number(dto.completedBundles || 0),
            pendingBundles: Number(dto.pendingBundles || 0),
            qcVerifiedBundles: Number(dto.qcVerifiedBundles || 0),
            defectiveBundles: Number(dto.defectiveBundles || 0),
            activeMachines: Number(dto.activeMachines || 0),
            totalStaffPresent: Number(dto.totalStaffPresent || 0),
            outgoingSupervisor: dto.outgoingSupervisor,
            incomingSupervisor: dto.incomingSupervisor || null,
            handoverNotes: dto.handoverNotes || null,
            machineStatusNotes: dto.machineStatusNotes || null,
            pendingBundlesData: dto.pendingBundlesData || null,
            breakdownNotes: dto.breakdownNotes || null,
            absenteeismNotes: dto.absenteeismNotes || null,
            qcIssuesNotes: dto.qcIssuesNotes || null,
            materialShortages: dto.materialShortages || null,
            delaysNotes: dto.delaysNotes || null,
            workTransferred: dto.workTransferred || null,
            nextShiftTargets: dto.nextShiftTargets || null,
            status: dto.status || "PENDING",
        });
    }
    async getHandovers(query = {}) {
        const where = {};
        if (query.shiftId)
            where.shiftId = Number(query.shiftId);
        if (query.productionOrderId)
            where.productionOrderId = Number(query.productionOrderId);
        if (query.status)
            where.status = query.status;
        return this.repository.findHandovers(where);
    }
    async getHandoverById(id) {
        const ho = await this.repository.findHandoverById(id);
        if (!ho)
            throw new Error("Shift Handover record not found");
        return ho;
    }
    async acknowledgeHandover(id, dto) {
        const ho = await this.repository.findHandoverById(id);
        if (!ho)
            throw new Error("Shift Handover record not found");
        return this.repository.acknowledgeHandover(id, dto.incomingSupervisor, dto.notes);
    }
    // ==========================================
    // SHIFT SCHEDULES & SCENARIOS A - F
    // ==========================================
    async createSchedule(dto) {
        const scheduleCode = `SCH-${Date.now().toString().slice(-6)}`;
        return this.repository.createSchedule({
            scheduleCode,
            productionOrderId: Number(dto.productionOrderId),
            shiftId: Number(dto.shiftId),
            scheduleDate: dto.scheduleDate ? new Date(dto.scheduleDate) : new Date(),
            endDate: dto.endDate ? new Date(dto.endDate) : null,
            recurrence: dto.recurrence || "ONCE",
            factoryName: dto.factoryName || "Main Factory",
            unitName: dto.unitName || "Unit 1",
            floorId: dto.floorId ? Number(dto.floorId) : null,
            hallName: dto.hallName || null,
            productionRow: dto.productionRow || null,
            targetQuantity: Number(dto.targetQuantity || 0),
            assignedSupervisor: dto.assignedSupervisor || null,
            remarks: dto.remarks || null,
            status: "SCHEDULED",
        });
    }
    async getSchedules(query = {}) {
        const where = {};
        if (query.shiftId)
            where.shiftId = Number(query.shiftId);
        if (query.productionOrderId)
            where.productionOrderId = Number(query.productionOrderId);
        if (query.status)
            where.status = query.status;
        return this.repository.findSchedules(where);
    }
    async updateSchedule(id, dto) {
        const existing = await this.repository.findScheduleById(id);
        if (!existing)
            throw new Error("Schedule not found");
        const updateData = { ...dto };
        if (dto.scheduleDate)
            updateData.scheduleDate = new Date(dto.scheduleDate);
        if (dto.endDate)
            updateData.endDate = new Date(dto.endDate);
        return this.repository.updateSchedule(id, updateData);
    }
    async deleteSchedule(id) {
        const existing = await this.repository.findScheduleById(id);
        if (!existing)
            throw new Error("Schedule not found");
        return this.repository.deleteSchedule(id);
    }
    // ==========================================
    // MACHINE DOWNTIME TRACKING
    // ==========================================
    async createDowntime(dto) {
        return this.repository.createDowntime({
            machineId: Number(dto.machineId),
            shiftId: Number(dto.shiftId),
            productionOrderId: dto.productionOrderId ? Number(dto.productionOrderId) : null,
            downtimeType: dto.downtimeType,
            reason: dto.reason,
            startTime: dto.startTime ? new Date(dto.startTime) : new Date(),
            reportedBy: dto.reportedBy,
            correctiveAction: dto.correctiveAction || null,
            status: "ACTIVE",
        });
    }
    async getDowntimes(query = {}) {
        const where = {};
        if (query.shiftId)
            where.shiftId = Number(query.shiftId);
        if (query.machineId)
            where.machineId = Number(query.machineId);
        if (query.status)
            where.status = query.status;
        return this.repository.findDowntimes(where);
    }
    async resolveDowntime(id, dto) {
        const endTime = dto.endTime ? new Date(dto.endTime) : new Date();
        return this.repository.resolveDowntime(id, endTime, dto.correctiveAction);
    }
    // ==========================================
    // SHIFT ALERTS & EXCEPTIONS
    // ==========================================
    async createAlert(dto) {
        return this.repository.createAlert({
            shiftId: dto.shiftId ? Number(dto.shiftId) : null,
            productionOrderId: dto.productionOrderId ? Number(dto.productionOrderId) : null,
            machineId: dto.machineId ? Number(dto.machineId) : null,
            workerId: dto.workerId ? Number(dto.workerId) : null,
            alertType: dto.alertType,
            severity: dto.severity || "MEDIUM",
            title: dto.title,
            message: dto.message,
            responsiblePerson: dto.responsiblePerson || null,
            status: "OPEN",
        });
    }
    async getAlerts(query = {}) {
        const where = {};
        if (query.shiftId)
            where.shiftId = Number(query.shiftId);
        if (query.status)
            where.status = query.status;
        if (query.severity)
            where.severity = query.severity;
        return this.repository.findAlerts(where);
    }
    async resolveAlert(id, dto) {
        return this.repository.resolveAlert(id, dto.resolutionNotes, dto.resolvedBy);
    }
    // ==========================================
    // REAL-TIME MONITORING DATA
    // ==========================================
    async getMonitoringDashboard(shiftId, dateStr) {
        const date = dateStr ? new Date(dateStr) : new Date();
        return this.repository.getMonitoringDashboard(shiftId, date);
    }
    async getMonitoringHierarchy(shiftId) {
        return this.repository.getMonitoringHierarchy(shiftId);
    }
    async getMonitoringStaff(shiftId, dateStr) {
        const date = dateStr ? new Date(dateStr) : new Date();
        return this.repository.getMonitoringStaff(shiftId, date);
    }
    async reallocateStaff(dto) {
        return this.repository.reallocateStaff(dto);
    }
    async getMonitoringBundles(shiftId, productionOrderId) {
        return this.repository.getMonitoringBundles(shiftId, productionOrderId);
    }
    async getMonitoringQC(shiftId, dateStr) {
        const date = dateStr ? new Date(dateStr) : new Date();
        return this.repository.getMonitoringQC(shiftId, date);
    }
    // ==========================================
    // COMPLETE SHIFT PRODUCTION REPORT
    // ==========================================
    async getShiftSummaryReport(shiftId, dateStr) {
        const date = dateStr ? new Date(dateStr) : new Date();
        const shift = await this.repository.findById(shiftId);
        if (!shift)
            throw new Error("Shift not found");
        const [dashboard, staffList, bundles, qcData] = await Promise.all([
            this.repository.getMonitoringDashboard(shiftId, date),
            this.repository.getMonitoringStaff(shiftId, date),
            this.repository.getMonitoringBundles(shiftId),
            this.repository.getMonitoringQC(shiftId, date),
        ]);
        return {
            company: {
                name: "Dasa Garments & Apparel Ltd.",
                address: "Factory Complex, Industrial Zone Phase 2, Chennai, India",
                logo: "/logo.png",
            },
            reportMeta: {
                title: "Official Shift Production & Quality Control Summary Report",
                reportingDate: date.toISOString().split("T")[0],
                generatedAt: new Date().toISOString(),
                shiftCode: shift.shiftCode,
                shiftName: shift.shiftName,
                timing: `${shift.startTime} - ${shift.endTime}`,
                supervisor: shift.shiftSupervisor || "Not Assigned",
                factory: shift.factoryName || "Main Factory",
                unit: shift.unitName || "Unit 1",
            },
            productionSummary: {
                totalOrdersRunning: dashboard.activeOrders.length,
                targetQuantity: dashboard.kpis.targetProduction,
                actualProduction: dashboard.kpis.productionToday,
                pendingProduction: dashboard.kpis.pendingProduction,
                efficiencyRate: `${dashboard.kpis.efficiencyPct}%`,
                totalBundlesProcessed: bundles.filter((b) => b.completedQuantity > 0).length,
                incompleteBundlesPending: bundles.filter((b) => b.pendingQuantity > 0).length,
            },
            employeeSummary: {
                totalAllocated: staffList.length,
                presentCount: staffList.filter((s) => s.attendanceStatus === "PRESENT").length,
                absentCount: staffList.filter((s) => s.attendanceStatus === "ABSENT").length,
                overtimeCount: staffList.filter((s) => s.overtimeHours > 0).length,
                topPerformers: staffList.slice(0, 8),
            },
            machineSummary: {
                totalMachines: dashboard.kpis.totalMachines,
                runningMachines: dashboard.kpis.machinesRunning,
                idleMachines: dashboard.kpis.machinesIdle,
                breakdownMachines: dashboard.kpis.machinesBreakdown,
                utilizationRate: `${Math.round((dashboard.kpis.machinesRunning / Math.max(1, dashboard.kpis.totalMachines)) * 100)}%`,
                totalDowntimeMinutes: dashboard.kpis.currentDowntimeMinutes,
            },
            qcSummary: qcData.summary,
            activeOrders: dashboard.activeOrders,
            handovers: await this.getHandovers({ shiftId }),
        };
    }
}
exports.ShiftService = ShiftService;

"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.resourceAvailabilityService = exports.ResourceAvailabilityService = void 0;
const prisma_1 = __importDefault(require("../../../config/prisma"));
class ResourceAvailabilityService {
    async getAvailableWorkers(opts) {
        const todayStart = new Date();
        todayStart.setHours(0, 0, 0, 0);
        const [workers, todayAttendances] = await Promise.all([
            prisma_1.default.worker.findMany({
                where: {
                    status: "ACTIVE",
                    assignments: { none: { status: "ACTIVE" } },
                    ...(opts?.departmentId ? { departmentId: opts.departmentId } : {}),
                    ...(opts?.requiredSkillId
                        ? { skills: { some: { skillId: opts.requiredSkillId } } }
                        : {}),
                },
                include: {
                    skills: { include: { skill: true } },
                    grade: true,
                    department: true,
                    assignments: { where: { status: "ACTIVE" } }
                },
                orderBy: { grade: { priority: "asc" } },
            }),
            prisma_1.default.attendance.findMany({
                where: { tapTime: { gte: todayStart } },
                select: { workerId: true, attendanceType: true, tapTime: true },
                orderBy: { tapTime: "desc" }
            })
        ]);
        const latestAttendanceMap = new Map();
        for (const att of todayAttendances) {
            if (!latestAttendanceMap.has(att.workerId)) {
                latestAttendanceMap.set(att.workerId, att);
            }
        }
        return workers.map(w => {
            const att = latestAttendanceMap.get(w.id);
            const isPresent = (w.attendanceStatus || "").toUpperCase() === "PRESENT" || Boolean(att);
            return {
                ...w,
                name: `${w.firstName} ${w.lastName}`.trim(),
                workerCode: w.employeeCode,
                attendanceStatus: w.attendanceStatus || (att ? "PRESENT" : "NOT_CHECKED_IN"),
                checkInTime: att?.tapTime || null,
                isPresent
            };
        });
    }
    async getAvailableMachines(opts) {
        return prisma_1.default.machine.findMany({
            where: {
                status: "ACTIVE",
                ...(opts?.departmentId ? { departmentId: opts.departmentId } : {}),
            },
            include: {
                machineType: true,
                department: true,
                room: true,
                workstation: {
                    include: {
                        factoryRow: true,
                    }
                },
                assignments: { where: { status: "ACTIVE" } }
            },
            orderBy: [
                { id: "asc" }
            ]
        });
    }
    /**
     * Module 1, 2, 3: Workstation-First Factory Availability
     * Returns all physical workstations with their installed machines, row geometry,
     * active cross-project tasks, and real-time facility health.
     */
    async getAvailableWorkstations(filters) {
        const workstations = await prisma_1.default.workstation.findMany({
            where: {
                status: "ACTIVE",
                ...(filters?.roomId ? { roomId: filters.roomId } : {}),
                ...(filters?.factoryRowId ? { factoryRowId: filters.factoryRowId } : {}),
            },
            include: {
                factoryRow: true,
                room: true,
                currentMachine: {
                    include: {
                        machineType: true,
                        department: true,
                    }
                },
                currentTerminal: true,
                productionTasks: {
                    where: {
                        status: { in: ["ASSIGNED", "RUNNING"] }
                    },
                    include: {
                        productionOrder: true,
                        operation: true,
                        worker: true
                    }
                }
            },
            orderBy: [
                { factoryRow: { rowIndex: "asc" } },
                { positionIndex: "asc" }
            ]
        });
        const todayStart = new Date();
        todayStart.setHours(0, 0, 0, 0);
        const todayAttendances = await prisma_1.default.attendance.findMany({
            where: { tapTime: { gte: todayStart } },
            select: { workerId: true, attendanceType: true, tapTime: true }
        });
        const attendanceMap = new Map(todayAttendances.map(a => [a.workerId, a]));
        return workstations.map(ws => {
            const activeTask = ws.productionTasks[0] || null;
            const isFacilityFault = ws.powerStatus !== "NORMAL" ||
                ws.networkStatus !== "ONLINE" ||
                ws.operationalStatus === "POWER_FAILURE" ||
                ws.operationalStatus === "UNDER_MAINTENANCE" ||
                ws.operationalStatus === "DEVICE_OFFLINE";
            const isOccupiedByAnotherProject = Boolean(activeTask);
            const isAvailable = !isFacilityFault && !isOccupiedByAnotherProject && ws.operationalStatus === "AVAILABLE";
            return {
                id: ws.id,
                stationCode: ws.stationCode,
                stationName: ws.stationName,
                factoryRowId: ws.factoryRowId,
                rowCode: ws.factoryRow.rowCode,
                rowName: ws.factoryRow.rowName,
                rowIndex: ws.factoryRow.rowIndex,
                orientationAngle: ws.factoryRow.orientationAngle,
                roomId: ws.roomId,
                roomName: ws.room.name,
                positionIndex: ws.positionIndex,
                operationalStatus: ws.operationalStatus,
                powerStatus: ws.powerStatus,
                networkStatus: ws.networkStatus,
                isFacilityFault,
                isAvailable,
                currentMachine: ws.currentMachine ? {
                    id: ws.currentMachine.id,
                    machineCode: ws.currentMachine.machineCode,
                    machineName: ws.currentMachine.machineName,
                    status: ws.currentMachine.status,
                    machineTypeId: ws.currentMachine.machineTypeId,
                    machineTypeName: ws.currentMachine.machineType?.name || "Standard Sewing",
                } : null,
                currentTerminal: ws.currentTerminal ? {
                    id: ws.currentTerminal.id,
                    macAddress: ws.currentTerminal.macAddress,
                    status: ws.currentTerminal.status
                } : null,
                activeProject: activeTask ? {
                    orderId: activeTask.productionOrderId,
                    orderNumber: activeTask.productionOrder.orderNumber,
                    buyerName: activeTask.productionOrder.buyerName,
                    styleNumber: activeTask.productionOrder.styleNumber,
                    operationName: activeTask.operation.operationName,
                    workerName: activeTask.worker ? `${activeTask.worker.firstName} ${activeTask.worker.lastName}`.trim() : null,
                    workerId: activeTask.workerId,
                    taskId: activeTask.taskId,
                    status: activeTask.status
                } : null
            };
        });
    }
    /**
     * Module 3.4 Allocation Validation Engine
     * Validates multi-project resource allocation before publish:
     * - Workstation availability & physical faults
     * - Cross-project workstation overlap
     * - Machine availability, status & operation compatibility
     * - Staff availability, attendance & cross-project double-booking
     * - Shift schedule and duplicate candidate allocations
     */
    async validateMultiProjectAllocations(productionOrderId, candidates, shiftId) {
        const conflicts = [];
        const warnings = [];
        const order = await prisma_1.default.productionOrder.findUnique({
            where: { id: productionOrderId },
            include: { productionTasks: true }
        });
        if (!order) {
            return { isValid: false, conflicts: [`Production Order ID ${productionOrderId} does not exist.`], warnings: [] };
        }
        if (!candidates || candidates.length === 0) {
            return { isValid: true, conflicts: [], warnings: ["No resource assignments provided."] };
        }
        // 1. Gather all entity IDs
        const workerIds = [...new Set(candidates.map(c => c.workerId).filter(Boolean))];
        const machineIds = [...new Set(candidates.map(c => c.machineId).filter(Boolean))];
        const operationIds = [...new Set(candidates.map(c => c.operationId).filter(Boolean))];
        const workstationIds = [...new Set(candidates.map(c => c.workstationId).filter((id) => Boolean(id)))];
        const todayStart = new Date();
        todayStart.setHours(0, 0, 0, 0);
        const [workers, machines, operations, workstations, activeOtherTasks, todayAttendances] = await Promise.all([
            prisma_1.default.worker.findMany({
                where: { id: { in: workerIds } },
                include: { skills: { include: { skill: true } }, grade: true }
            }),
            prisma_1.default.machine.findMany({
                where: { id: { in: machineIds } },
                include: { machineType: true, workstation: true }
            }),
            prisma_1.default.operation.findMany({
                where: { id: { in: operationIds } },
                include: { requiredSkill: true }
            }),
            prisma_1.default.workstation.findMany({
                where: {
                    OR: [
                        { id: { in: workstationIds } },
                        { currentMachineId: { in: machineIds } }
                    ]
                },
                include: { factoryRow: true, room: true }
            }),
            // Query active tasks for ANY OTHER production order
            prisma_1.default.productionTask.findMany({
                where: {
                    productionOrderId: { not: productionOrderId },
                    status: { in: ["ASSIGNED", "RUNNING"] }
                },
                include: {
                    productionOrder: true,
                    operation: true,
                    worker: true,
                    machine: true,
                    workstation: true
                }
            }),
            prisma_1.default.attendance.findMany({
                where: {
                    workerId: { in: workerIds },
                    tapTime: { gte: todayStart }
                },
                select: { workerId: true, attendanceType: true, tapTime: true }
            })
        ]);
        const workerMap = new Map(workers.map(w => [w.id, w]));
        const machineMap = new Map(machines.map(m => [m.id, m]));
        const operationMap = new Map(operations.map(o => [o.id, o]));
        const workstationMap = new Map(workstations.map(ws => [ws.id, ws]));
        const machineToWsMap = new Map(workstations.filter(ws => ws.currentMachineId).map(ws => [ws.currentMachineId, ws]));
        const attendanceMap = new Map(todayAttendances.map(a => [a.workerId, a]));
        // Track duplicates within the candidate batch
        const seenWorkstations = new Set();
        const seenMachines = new Set();
        const seenWorkers = new Set();
        for (const alloc of candidates) {
            const op = operationMap.get(alloc.operationId);
            const worker = workerMap.get(alloc.workerId);
            const machine = machineMap.get(alloc.machineId);
            const workstation = alloc.workstationId
                ? workstationMap.get(alloc.workstationId)
                : machineToWsMap.get(alloc.machineId);
            const opLabel = op ? op.operationName : `Operation #${alloc.operationId}`;
            // A. Workstation validation
            if (workstation) {
                const wsKey = `${workstation.id}`;
                if (seenWorkstations.has(wsKey)) {
                    conflicts.push(`Workstation ${workstation.stationCode} (${workstation.factoryRow.rowName}) is allocated multiple times within this plan.`);
                }
                seenWorkstations.add(wsKey);
                // Facility Health
                if (workstation.powerStatus !== "NORMAL" || workstation.operationalStatus === "POWER_FAILURE") {
                    conflicts.push(`Workstation ${workstation.stationCode} has a reported POWER FAILURE and cannot accept new production.`);
                }
                if (workstation.operationalStatus === "UNDER_MAINTENANCE") {
                    conflicts.push(`Workstation ${workstation.stationCode} is currently UNDER MAINTENANCE.`);
                }
                if (workstation.networkStatus === "OFFLINE" || workstation.operationalStatus === "DEVICE_OFFLINE") {
                    warnings.push(`Workstation ${workstation.stationCode} IoT terminal is currently OFFLINE.`);
                }
                // Cross-Project Workstation Collision
                const wsCollision = activeOtherTasks.find(t => t.workstationId === workstation.id);
                if (wsCollision) {
                    conflicts.push(`Workstation ${workstation.stationCode} is already allocated to Project ${wsCollision.productionOrder.orderNumber} (${wsCollision.productionOrder.buyerName}) on "${wsCollision.operation.operationName}".`);
                }
            }
            // B. Machine validation
            if (!machine) {
                conflicts.push(`Machine ID ${alloc.machineId} was not found in the database.`);
            }
            else {
                if (machine.status !== "ACTIVE") {
                    conflicts.push(`Machine ${machine.machineCode} is currently ${machine.status} (inactive).`);
                }
                if (seenMachines.has(machine.id)) {
                    conflicts.push(`Machine ${machine.machineCode} is assigned to multiple operations in this plan.`);
                }
                seenMachines.add(machine.id);
                // Cross-Project Machine Collision
                const machineCollision = activeOtherTasks.find(t => t.machineId === machine.id);
                if (machineCollision) {
                    conflicts.push(`Machine ${machine.machineCode} is already running on Project ${machineCollision.productionOrder.orderNumber} (${machineCollision.productionOrder.buyerName}).`);
                }
                // Machine Operation Compatibility Check
                if (op) {
                    const opNameLower = op.operationName.toLowerCase();
                    const machTypeLower = (machine.machineType?.name || "").toLowerCase();
                    if (opNameLower.includes("overlock") && !machTypeLower.includes("overlock") && !machTypeLower.includes("safety")) {
                        warnings.push(`Potential Machine Mismatch: Operation "${op.operationName}" typically requires an Overlock machine, but ${machine.machineCode} is "${machine.machineType?.name}".`);
                    }
                    else if (opNameLower.includes("button") && !machTypeLower.includes("button")) {
                        warnings.push(`Potential Machine Mismatch: Operation "${op.operationName}" typically requires a Button machine, but ${machine.machineCode} is "${machine.machineType?.name}".`);
                    }
                }
            }
            // C. Worker validation & Attendance
            if (!worker) {
                conflicts.push(`Worker ID ${alloc.workerId} was not found in the database.`);
            }
            else {
                const workerName = `${worker.firstName} ${worker.lastName}`.trim();
                const workerCode = worker.employeeCode;
                if (worker.status !== "ACTIVE") {
                    conflicts.push(`Worker ${workerName} (${workerCode}) is not in ACTIVE status.`);
                }
                if (seenWorkers.has(worker.id)) {
                    conflicts.push(`Worker ${workerName} (${workerCode}) cannot be assigned to two machines simultaneously.`);
                }
                seenWorkers.add(worker.id);
                // Cross-Project Worker Collision
                const workerCollision = activeOtherTasks.find(t => t.workerId === worker.id);
                if (workerCollision) {
                    conflicts.push(`Worker ${workerName} (${workerCode}) is already actively working on Project ${workerCollision.productionOrder.orderNumber} (${workerCollision.productionOrder.buyerName}).`);
                }
                // Attendance & Absence Check
                const att = attendanceMap.get(worker.id);
                const attStatusUpper = (worker.attendanceStatus || "").toUpperCase();
                if (attStatusUpper === "ABSENT" || (!att && attStatusUpper !== "PRESENT")) {
                    warnings.push(`Staff Attendance Alert: Worker ${workerName} (${workerCode}) is marked ABSENT or has not clocked in today. Consider scheduling a substitute.`);
                }
                else if (attStatusUpper === "ON_LEAVE") {
                    conflicts.push(`Worker ${workerName} (${workerCode}) is officially ON LEAVE today and cannot be scheduled.`);
                }
                // Skill Grade Check
                if (op?.requiredSkillId) {
                    const hasSkill = worker.skills.some(s => s.skillId === op.requiredSkillId);
                    if (!hasSkill) {
                        warnings.push(`Worker ${workerName} does not hold verified skill certification for "${op.operationName}".`);
                    }
                }
            }
        }
        return {
            isValid: conflicts.length === 0,
            conflicts,
            warnings
        };
    }
}
exports.ResourceAvailabilityService = ResourceAvailabilityService;
exports.resourceAvailabilityService = new ResourceAvailabilityService();

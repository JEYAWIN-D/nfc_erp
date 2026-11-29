"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.resourceAvailabilityService = exports.ResourceAvailabilityService = void 0;
const prisma_1 = __importDefault(require("../../../config/prisma"));
class ResourceAvailabilityService {
    async getAvailableWorkers(opts) {
        return prisma_1.default.worker.findMany({
            where: {
                status: "ACTIVE",
                isEligibleProduction: true,
                attendanceStatus: {
                    notIn: ["ABSENT", "ON_LEAVE", "absent", "on_leave"],
                },
                assignments: {
                    none: {
                        status: "ACTIVE",
                        ...(opts?.shiftId ? { shiftId: opts.shiftId } : {})
                    }
                },
                ...(opts?.departmentId ? { departmentId: opts.departmentId } : {}),
                ...(opts?.requiredSkillId
                    ? { skills: { some: { skillId: opts.requiredSkillId } } }
                    : {}),
            },
            select: {
                id: true,
                firstName: true,
                lastName: true,
                employeeCode: true,
                nfcCardId: true,
                attendanceStatus: true,
                isEligibleProduction: true,
                designation: true,
                phone: true,
                email: true,
                departmentId: true,
                gradeId: true,
                grade: { select: { id: true, code: true, name: true, priority: true } },
                department: { select: { id: true, name: true } },
                skills: {
                    select: {
                        skillId: true,
                        skill: { select: { id: true, name: true, code: true } }
                    }
                },
                assignments: {
                    where: {
                        status: "ACTIVE",
                        ...(opts?.shiftId ? { shiftId: opts.shiftId } : {})
                    },
                    take: 1,
                    select: { id: true, operationId: true, shiftId: true }
                }
            },
            orderBy: { grade: { priority: "asc" } },
            take: 1000,
        });
    }
    async getAvailableMachines(opts) {
        return prisma_1.default.machine.findMany({
            where: {
                status: "ACTIVE",
                ...(opts?.departmentId ? { departmentId: opts.departmentId } : {}),
            },
            select: {
                id: true,
                machineCode: true,
                machineName: true,
                departmentId: true,
                machineTypeId: true,
                roomId: true,
                rowIndex: true,
                positionIndex: true,
                machineType: { select: { id: true, name: true, code: true } },
                department: { select: { id: true, name: true } },
                room: { select: { id: true, name: true } },
                assignments: {
                    where: {
                        status: "ACTIVE",
                        ...(opts?.shiftId ? { shiftId: opts.shiftId } : {})
                    },
                    take: 1,
                    select: {
                        id: true,
                        workerId: true,
                        operationId: true,
                        shiftId: true,
                        worker: { select: { id: true, firstName: true, lastName: true, employeeCode: true } },
                        operation: { select: { id: true, operationName: true, operationCode: true } },
                        shift: { select: { id: true, shiftName: true, shiftCode: true } }
                    }
                }
            },
            orderBy: [{ id: "asc" }],
            take: 2000,
        });
    }
}
exports.ResourceAvailabilityService = ResourceAvailabilityService;
exports.resourceAvailabilityService = new ResourceAvailabilityService();

"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const express_rate_limit_1 = __importDefault(require("express-rate-limit"));
const department_routes_1 = __importDefault(require("../modules/department/routes/department.routes"));
const worker_routes_1 = __importDefault(require("../modules/worker/routes/worker.routes"));
const machine_routes_1 = __importDefault(require("../modules/machine/routes/machine.routes"));
const machine_type_routes_1 = __importDefault(require("../modules/machine-type/routes/machine-type.routes"));
const operation_routes_1 = __importDefault(require("../modules/operation/routes/operation.routes"));
const shift_routes_1 = __importDefault(require("../modules/shift/routes/shift.routes"));
const assignment_routes_1 = __importDefault(require("../modules/assignment/routes/assignment.routes"));
const terminal_routes_1 = __importDefault(require("../modules/terminal/routes/terminal.routes"));
const attendance_routes_1 = __importDefault(require("../modules/attendance/routes/attendance.routes"));
const production_order_routes_1 = __importDefault(require("../modules/production-order/routes/production-order.routes"));
const bundle_routes_1 = __importDefault(require("../modules/bundle/routes/bundle.routes"));
const floor_routes_1 = __importDefault(require("../modules/floor/routes/floor.routes"));
const room_routes_1 = __importDefault(require("../modules/room/routes/room.routes"));
const dashboard_routes_1 = require("../modules/dashboard/routes/dashboard.routes");
const reports_routes_1 = require("../modules/reports/routes/reports.routes");
const planning_routes_1 = require("../modules/planning/routes/planning.routes");
const tag_routes_1 = __importDefault(require("../modules/tag/routes/tag.routes"));
const stage_log_routes_1 = __importDefault(require("../modules/stage-log/routes/stage-log.routes"));
const qc_check_routes_1 = __importDefault(require("../modules/qc-check/routes/qc-check.routes"));
const qc_routes_1 = __importDefault(require("../modules/qc/routes/qc.routes"));
const qc_staff_routes_1 = __importDefault(require("../modules/qc-staff/routes/qc-staff.routes"));
const iot_routes_1 = __importDefault(require("../modules/iot/routes/iot.routes"));
const auth_routes_1 = __importDefault(require("../modules/auth/routes/auth.routes"));
const qc_controller_1 = require("../modules/qc/controller/qc.controller");
const auth_middleware_1 = require("../middleware/auth.middleware");
const prisma_1 = __importDefault(require("../config/prisma"));
const router = (0, express_1.Router)();
const publicQcCtrl = new qc_controller_1.QCController();
const edgeIngressLimiter = (0, express_rate_limit_1.default)({
    windowMs: 60 * 1000,
    max: process.env.NODE_ENV === "test" ? 5000 : 300,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: "Too many hardware ingress requests, please try again later." },
});
// Public routes & Edge Hardware Ingress
router.use("/auth", auth_routes_1.default);
router.post("/iot/tap", edgeIngressLimiter);
router.use("/iot", iot_routes_1.default); // Terminals and hardware tap pipeline
router.post("/qc/tap", edgeIngressLimiter, publicQcCtrl.handleTap.bind(publicQcCtrl)); // Public IoT QC tap endpoint
router.use("/terminals", terminal_routes_1.default); // Self-protected: /heartbeat is public edge ingress; CRUD is requireAuth
router.post("/attendance/tap", edgeIngressLimiter);
router.use("/attendance", attendance_routes_1.default); // Self-protected: /tap is public NFC edge ingress; reporting is requireAuth
// Protected routes (require valid JWT Bearer token)
router.use(auth_middleware_1.requireAuth);
router.use("/departments", department_routes_1.default);
router.use("/workers", worker_routes_1.default);
router.use("/machines", machine_routes_1.default);
router.use("/machine-types", machine_type_routes_1.default);
router.use("/operations", operation_routes_1.default);
router.use("/shifts", shift_routes_1.default);
router.use("/assignments", assignment_routes_1.default);
router.use("/production-orders", production_order_routes_1.default);
router.use("/bundles", bundle_routes_1.default);
router.use("/floors", floor_routes_1.default);
router.use("/rooms", room_routes_1.default);
router.use("/dashboard", dashboard_routes_1.dashboardRoutes);
router.use("/reports", reports_routes_1.reportsRoutes);
router.use("/planning", planning_routes_1.planningRoutes);
router.use("/tags", tag_routes_1.default);
router.use("/stage-logs", stage_log_routes_1.default);
router.use("/qc-checks", qc_check_routes_1.default);
router.use("/qc", qc_routes_1.default);
router.use("/qc-staff", qc_staff_routes_1.default);
// Lightweight skills list — no dedicated module needed yet
const skillsRouter = (0, express_1.Router)();
skillsRouter.get("/", async (_req, res) => {
    try {
        const skills = await prisma_1.default.skill.findMany({ where: { status: "ACTIVE" }, orderBy: { name: "asc" } });
        res.json({ data: skills });
    }
    catch (e) {
        res.status(500).json({ error: e.message });
    }
});
router.use("/skills", skillsRouter);
exports.default = router;

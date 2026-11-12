"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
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
const iot_routes_1 = __importDefault(require("../modules/iot/routes/iot.routes"));
const live_factory_routes_1 = __importDefault(require("../modules/live-factory/routes/live-factory.routes"));
const auth_routes_1 = __importDefault(require("../modules/auth/routes/auth.routes"));
const auth_middleware_1 = require("../middleware/auth.middleware");
const router = (0, express_1.Router)();
// 1. Public Authentication Endpoints
router.use("/auth", auth_routes_1.default);
// 2. Hardware Edge Endpoints (NFC tap & reader ingress)
router.use("/iot", iot_routes_1.default);
// 3. Mixed Endpoints (terminal & attendance have internal public/protected separation)
router.use("/terminals", terminal_routes_1.default);
router.use("/attendance", attendance_routes_1.default);
// 4. Protected Management & Operations Endpoints (Require Valid Bearer Token)
router.use("/departments", auth_middleware_1.requireAuth, department_routes_1.default);
router.use("/workers", auth_middleware_1.requireAuth, worker_routes_1.default);
router.use("/machines", auth_middleware_1.requireAuth, machine_routes_1.default);
router.use("/machine-types", auth_middleware_1.requireAuth, machine_type_routes_1.default);
router.use("/operations", auth_middleware_1.requireAuth, operation_routes_1.default);
router.use("/shifts", auth_middleware_1.requireAuth, shift_routes_1.default);
router.use("/assignments", auth_middleware_1.requireAuth, assignment_routes_1.default);
router.use("/production-orders", auth_middleware_1.requireAuth, production_order_routes_1.default);
router.use("/bundles", auth_middleware_1.requireAuth, bundle_routes_1.default);
router.use("/floors", auth_middleware_1.requireAuth, floor_routes_1.default);
router.use("/rooms", auth_middleware_1.requireAuth, room_routes_1.default);
router.use("/dashboard", auth_middleware_1.requireAuth, dashboard_routes_1.dashboardRoutes);
router.use("/reports", auth_middleware_1.requireAuth, reports_routes_1.reportsRoutes);
router.use("/planning", auth_middleware_1.requireAuth, planning_routes_1.planningRoutes);
router.use("/tags", auth_middleware_1.requireAuth, tag_routes_1.default);
router.use("/stage-logs", auth_middleware_1.requireAuth, stage_log_routes_1.default);
router.use("/qc-checks", auth_middleware_1.requireAuth, qc_check_routes_1.default);
router.use("/live-factory", auth_middleware_1.requireAuth, live_factory_routes_1.default);
exports.default = router;

import { Router } from "express";

import departmentRoutes from "../modules/department/routes/department.routes";
import workerRoutes from "../modules/worker/routes/worker.routes";
import machineRoutes from "../modules/machine/routes/machine.routes";
import machineTypeRoutes from "../modules/machine-type/routes/machine-type.routes";
import operationRoutes from "../modules/operation/routes/operation.routes";
import shiftRoutes from "../modules/shift/routes/shift.routes";
import assignmentRoutes from "../modules/assignment/routes/assignment.routes";
import terminalRoutes from "../modules/terminal/routes/terminal.routes";
import attendanceRoutes from "../modules/attendance/routes/attendance.routes";
import productionOrderRoutes from "../modules/production-order/routes/production-order.routes";
import bundleRoutes from "../modules/bundle/routes/bundle.routes";
import floorRoutes from "../modules/floor/routes/floor.routes";
import roomRoutes from "../modules/room/routes/room.routes";

import { dashboardRoutes } from "../modules/dashboard/routes/dashboard.routes";
import { reportsRoutes } from "../modules/reports/routes/reports.routes";
import { planningRoutes } from "../modules/planning/routes/planning.routes";
import tagRoutes from "../modules/tag/routes/tag.routes";
import stageLogRoutes from "../modules/stage-log/routes/stage-log.routes";
import qcCheckRoutes from "../modules/qc-check/routes/qc-check.routes";
import iotRoutes from "../modules/iot/routes/iot.routes";
import liveFactoryRoutes from "../modules/live-factory/routes/live-factory.routes";
import authRoutes from "../modules/auth/routes/auth.routes";
import { requireAuth } from "../middleware/auth.middleware";

const router = Router();

// 1. Public Authentication Endpoints
router.use("/auth", authRoutes);

// 2. Hardware Edge Endpoints (NFC tap & reader ingress)
router.use("/iot", iotRoutes);

// 3. Mixed Endpoints (terminal & attendance have internal public/protected separation)
router.use("/terminals", terminalRoutes);
router.use("/attendance", attendanceRoutes);

// 4. Protected Management & Operations Endpoints (Require Valid Bearer Token)
router.use("/departments", requireAuth, departmentRoutes);
router.use("/workers", requireAuth, workerRoutes);
router.use("/machines", requireAuth, machineRoutes);
router.use("/machine-types", requireAuth, machineTypeRoutes);
router.use("/operations", requireAuth, operationRoutes);
router.use("/shifts", requireAuth, shiftRoutes);
router.use("/assignments", requireAuth, assignmentRoutes);
router.use("/production-orders", requireAuth, productionOrderRoutes);
router.use("/bundles", requireAuth, bundleRoutes);
router.use("/floors", requireAuth, floorRoutes);
router.use("/rooms", requireAuth, roomRoutes);
router.use("/dashboard", requireAuth, dashboardRoutes);
router.use("/reports", requireAuth, reportsRoutes);
router.use("/planning", requireAuth, planningRoutes);
router.use("/tags", requireAuth, tagRoutes);
router.use("/stage-logs", requireAuth, stageLogRoutes);
router.use("/qc-checks", requireAuth, qcCheckRoutes);
router.use("/live-factory", requireAuth, liveFactoryRoutes);

export default router;
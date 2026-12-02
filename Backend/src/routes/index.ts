import { Router } from "express";
import rateLimit from "express-rate-limit";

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
import qcRoutes from "../modules/qc/routes/qc.routes";
import qcStaffRoutes from "../modules/qc-staff/routes/qc-staff.routes";
import iotRoutes from "../modules/iot/routes/iot.routes";
import authRoutes from "../modules/auth/routes/auth.routes";
import { QCController } from "../modules/qc/controller/qc.controller";
import { requireAuth } from "../middleware/auth.middleware";
import prisma from "../config/prisma";

const router = Router();
const publicQcCtrl = new QCController();

const edgeIngressLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: process.env.NODE_ENV === "test" ? 5000 : 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many hardware ingress requests, please try again later." },
});

// Public routes & Edge Hardware Ingress
router.use("/auth", authRoutes);
router.post("/iot/tap", edgeIngressLimiter);
router.use("/iot", iotRoutes); // Terminals and hardware tap pipeline
router.post("/qc/tap", edgeIngressLimiter, publicQcCtrl.handleTap.bind(publicQcCtrl)); // Public IoT QC tap endpoint
router.use("/terminals", terminalRoutes); // Self-protected: /heartbeat is public edge ingress; CRUD is requireAuth
router.post("/attendance/tap", edgeIngressLimiter);
router.use("/attendance", attendanceRoutes); // Self-protected: /tap is public NFC edge ingress; reporting is requireAuth

// Protected routes (require valid JWT Bearer token)
router.use(requireAuth);

router.use("/departments", departmentRoutes);
router.use("/workers", workerRoutes);
router.use("/machines", machineRoutes);
router.use("/machine-types", machineTypeRoutes);
router.use("/operations", operationRoutes);
router.use("/shifts", shiftRoutes);
router.use("/assignments", assignmentRoutes);
router.use("/production-orders", productionOrderRoutes);
router.use("/bundles", bundleRoutes);
router.use("/floors", floorRoutes);
router.use("/rooms", roomRoutes);

router.use("/dashboard", dashboardRoutes);
router.use("/reports", reportsRoutes);
router.use("/planning", planningRoutes);
router.use("/tags", tagRoutes);
router.use("/stage-logs", stageLogRoutes);
router.use("/qc-checks", qcCheckRoutes);
router.use("/qc", qcRoutes);
router.use("/qc-staff", qcStaffRoutes);

// Lightweight skills list — no dedicated module needed yet
const skillsRouter = Router();
skillsRouter.get("/", async (_req, res) => {
  try {
    const skills = await prisma.skill.findMany({ where: { status: "ACTIVE" }, orderBy: { name: "asc" } });
    res.json({ data: skills });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});
router.use("/skills", skillsRouter);

export default router;
import { Router } from "express";
import { AttendanceController } from "../controller/attendance.controller";
import { requireAuth } from "../../../middleware/auth.middleware";

const router = Router();
const attendanceController = new AttendanceController();

// Edge device NFC tap endpoint (public / terminal ingress)
router.post("/tap", attendanceController.tapAttendance);

// Management & manual endpoints (authenticated)
router.post("/manual", requireAuth, attendanceController.recordManualAttendance);

// Management endpoints (authenticated)
router.get("/", requireAuth, attendanceController.getAllAttendances);
router.get("/today", requireAuth, attendanceController.getTodayAttendances);
router.get("/worker/:id", requireAuth, attendanceController.getWorkerAttendances);

export default router;

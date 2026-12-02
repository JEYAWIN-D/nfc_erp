"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const attendance_controller_1 = require("../controller/attendance.controller");
const auth_middleware_1 = require("../../../middleware/auth.middleware");
const router = (0, express_1.Router)();
const attendanceController = new attendance_controller_1.AttendanceController();
// Edge device NFC tap endpoint (public / terminal ingress)
router.post("/tap", attendanceController.tapAttendance);
// Management & manual endpoints (authenticated)
router.post("/manual", auth_middleware_1.requireAuth, attendanceController.recordManualAttendance);
// Management endpoints (authenticated)
router.get("/", auth_middleware_1.requireAuth, attendanceController.getAllAttendances);
router.get("/today", auth_middleware_1.requireAuth, attendanceController.getTodayAttendances);
router.get("/worker/:id", auth_middleware_1.requireAuth, attendanceController.getWorkerAttendances);
exports.default = router;

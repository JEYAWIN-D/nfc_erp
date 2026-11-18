"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const shift_controller_1 = require("../controller/shift.controller");
const router = (0, express_1.Router)();
const controller = new shift_controller_1.ShiftController();
// 1. Shift Monitoring & Live Views (Must come before /:id routes)
router.get("/monitoring/dashboard", controller.getMonitoringDashboard);
router.get("/monitoring/hierarchy", controller.getMonitoringHierarchy);
router.get("/monitoring/staff", controller.getMonitoringStaff);
router.post("/monitoring/staff/reallocate", controller.reallocateStaff);
router.get("/monitoring/bundles", controller.getMonitoringBundles);
router.get("/monitoring/qc", controller.getMonitoringQC);
// 2. Shift Handovers
router.post("/handover", controller.createHandover);
router.get("/handover", controller.getHandovers);
router.get("/handover/:id", controller.getHandoverById);
router.patch("/handover/:id/acknowledge", controller.acknowledgeHandover);
// 3. Shift Schedules & Scenarios A - F
router.post("/schedules", controller.createSchedule);
router.get("/schedules", controller.getSchedules);
router.put("/schedules/:id", controller.updateSchedule);
router.delete("/schedules/:id", controller.deleteSchedule);
// 4. Machine Downtimes
router.post("/downtime", controller.createDowntime);
router.get("/downtime", controller.getDowntimes);
router.patch("/downtime/:id/resolve", controller.resolveDowntime);
// 5. Shift Alerts & Exceptions
router.post("/alerts", controller.createAlert);
router.get("/alerts", controller.getAlerts);
router.patch("/alerts/:id/resolve", controller.resolveAlert);
// 6. Complete Shift Production Report
router.get("/:id/report", controller.getShiftSummaryReport);
// 7. Shift Master CRUD
router.post("/", controller.create);
router.get("/", controller.getAll);
router.get("/:id", controller.getById);
router.put("/:id", controller.update);
router.patch("/:id/status", controller.changeStatus);
router.delete("/:id", controller.delete);
exports.default = router;

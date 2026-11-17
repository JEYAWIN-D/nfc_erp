"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const qc_controller_1 = require("../controller/qc.controller");
const router = (0, express_1.Router)();
const ctrl = new qc_controller_1.QCController();
// Allocations
router.post('/allocations', ctrl.allocateStaff.bind(ctrl));
router.get('/allocations', ctrl.getAllocations.bind(ctrl));
router.get('/allocations/:id', ctrl.getAllocationById.bind(ctrl));
router.put('/allocations/:id', ctrl.updateAllocation.bind(ctrl));
router.post('/allocations/swap', ctrl.swapStaff.bind(ctrl));
router.post('/allocations/transfer', ctrl.transferLocation.bind(ctrl));
router.delete('/allocations/:id', ctrl.deleteAllocation.bind(ctrl));
router.get('/allocations/history/:productionOrderId', ctrl.getAllocationHistory.bind(ctrl));
// RFID Tap Event (First Tap / Second Tap)
router.post('/tap', ctrl.handleTap.bind(ctrl));
// Inspection Sessions
router.get('/sessions', ctrl.getSessions.bind(ctrl));
router.get('/sessions/:id', ctrl.getSessionById.bind(ctrl));
router.post('/sessions/:id/submit', ctrl.submitInspection.bind(ctrl));
router.post('/sessions/:id/supervisor-close', ctrl.supervisorClose.bind(ctrl));
// Defects
router.get('/defects', ctrl.getDefects.bind(ctrl));
router.put('/defects/:id', ctrl.updateDefect.bind(ctrl));
// Categories
router.get('/categories', ctrl.getDefectCategories.bind(ctrl));
router.post('/categories', ctrl.createDefectCategory.bind(ctrl));
// Dashboard & Reports
router.get('/dashboard', ctrl.getQCDashboard.bind(ctrl));
router.get('/reports/project/:productionOrderId', ctrl.getProjectReport.bind(ctrl));
router.get('/reports/factory', ctrl.getFactoryReport.bind(ctrl));
router.get('/reports/staff-allocation', ctrl.getStaffAllocationReport.bind(ctrl));
// Rules
router.get('/rules', ctrl.getInspectionRules.bind(ctrl));
router.post('/rules', ctrl.saveInspectionRule.bind(ctrl));
exports.default = router;

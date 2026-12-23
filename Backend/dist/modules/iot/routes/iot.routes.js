"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const iot_controller_1 = require("../controller/iot.controller");
const iot_demo_controller_1 = require("../controller/iot-demo.controller");
const iot_monitoring_controller_1 = require("../controller/iot-monitoring.controller");
const auth_middleware_1 = require("../../../middleware/auth.middleware");
const router = (0, express_1.Router)();
const ctrl = new iot_controller_1.IotController();
// ==========================================
// 1. HARDWARE INGRESS (No Auth required for edge IoT devices)
// ==========================================
router.post('/tap', ctrl.handleTap.bind(ctrl));
router.post('/scan', ctrl.handleScan.bind(ctrl));
router.post('/signal', iot_monitoring_controller_1.iotMonitoringController.handleSignal.bind(iot_monitoring_controller_1.iotMonitoringController));
router.post('/command/:commandUuid/ack', iot_monitoring_controller_1.iotMonitoringController.acknowledgeCommand.bind(iot_monitoring_controller_1.iotMonitoringController));
router.post('/reprocess', auth_middleware_1.requireAuth, ctrl.reprocessPending.bind(ctrl));
// ==========================================
// 2. CENTRAL IOT COMMUNICATION MONITORING
// ==========================================
router.get('/monitoring/commands', auth_middleware_1.requireAuth, iot_monitoring_controller_1.iotMonitoringController.getCommands.bind(iot_monitoring_controller_1.iotMonitoringController));
router.get('/monitoring/events', auth_middleware_1.requireAuth, iot_monitoring_controller_1.iotMonitoringController.getEvents.bind(iot_monitoring_controller_1.iotMonitoringController));
router.get('/monitoring/sessions', auth_middleware_1.requireAuth, iot_monitoring_controller_1.iotMonitoringController.getOperatorSessions.bind(iot_monitoring_controller_1.iotMonitoringController));
router.get('/monitoring/machine-status', auth_middleware_1.requireAuth, iot_monitoring_controller_1.iotMonitoringController.getLiveMachineStatus.bind(iot_monitoring_controller_1.iotMonitoringController));
router.get('/monitoring/stats', auth_middleware_1.requireAuth, iot_monitoring_controller_1.iotMonitoringController.getMonitoringStats.bind(iot_monitoring_controller_1.iotMonitoringController));
router.post('/command/:commandUuid/retry', auth_middleware_1.requireAuth, iot_monitoring_controller_1.iotMonitoringController.retryCommand.bind(iot_monitoring_controller_1.iotMonitoringController));
// ==========================================
// 3. IOT TESTING & DEVICE SIMULATOR SUITE
// ==========================================
router.post('/simulate/device-ack', auth_middleware_1.requireAuth, iot_monitoring_controller_1.iotMonitoringController.simulateDeviceAck.bind(iot_monitoring_controller_1.iotMonitoringController));
router.post('/simulate/nfc-tap', auth_middleware_1.requireAuth, iot_monitoring_controller_1.iotMonitoringController.simulateNfcTap.bind(iot_monitoring_controller_1.iotMonitoringController));
router.post('/simulate/bundle-scan', auth_middleware_1.requireAuth, iot_monitoring_controller_1.iotMonitoringController.simulateBundleScan.bind(iot_monitoring_controller_1.iotMonitoringController));
// ==========================================
// 4. FLOOR EXECUTION / DEMO ENDPOINTS (Authenticated)
// ==========================================
router.get('/demo-data/:machineId', auth_middleware_1.requireAuth, ctrl.getDemoData.bind(ctrl));
router.post('/demo-scan/:machineId', auth_middleware_1.requireAuth, ctrl.simulateDemoScan.bind(ctrl));
router.get('/demo/context', auth_middleware_1.requireAuth, iot_demo_controller_1.iotDemoController.getContext.bind(iot_demo_controller_1.iotDemoController));
router.post('/demo/worker/toggle', auth_middleware_1.requireAuth, iot_demo_controller_1.iotDemoController.toggleWorker.bind(iot_demo_controller_1.iotDemoController));
router.post('/demo/operator/leave', auth_middleware_1.requireAuth, iot_demo_controller_1.iotDemoController.setOperatorLeave.bind(iot_demo_controller_1.iotDemoController));
router.post('/demo/operator/swap', auth_middleware_1.requireAuth, iot_demo_controller_1.iotDemoController.swapOperator.bind(iot_demo_controller_1.iotDemoController));
router.post('/demo/machine/toggle', auth_middleware_1.requireAuth, iot_demo_controller_1.iotDemoController.toggleMachine.bind(iot_demo_controller_1.iotDemoController));
router.post('/demo/bundle/advance', auth_middleware_1.requireAuth, iot_demo_controller_1.iotDemoController.advanceBundle.bind(iot_demo_controller_1.iotDemoController));
router.post('/demo/bundle/qc-verify', auth_middleware_1.requireAuth, iot_demo_controller_1.iotDemoController.verifyBundleQC.bind(iot_demo_controller_1.iotDemoController));
router.post('/demo/reset', auth_middleware_1.requireAuth, iot_demo_controller_1.iotDemoController.resetDemo.bind(iot_demo_controller_1.iotDemoController));
router.get('/demo/logs', auth_middleware_1.requireAuth, iot_demo_controller_1.iotDemoController.getActivityLogs.bind(iot_demo_controller_1.iotDemoController));
exports.default = router;

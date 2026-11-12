"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const iot_controller_1 = require("../controller/iot.controller");
const iot_demo_controller_1 = require("../controller/iot-demo.controller");
const router = (0, express_1.Router)();
const ctrl = new iot_controller_1.IotController();
// Existing production endpoints
router.post('/scan', ctrl.handleScan.bind(ctrl));
router.get('/demo-data/:machineId', ctrl.getDemoData.bind(ctrl));
router.post('/demo-scan/:machineId', ctrl.simulateDemoScan.bind(ctrl));
// Dedicated Order-Driven IoT Demo Module endpoints (/api/v1/iot/demo/*)
router.get('/demo/context', iot_demo_controller_1.iotDemoController.getContext.bind(iot_demo_controller_1.iotDemoController));
router.post('/demo/worker/toggle', iot_demo_controller_1.iotDemoController.toggleWorker.bind(iot_demo_controller_1.iotDemoController));
router.post('/demo/machine/toggle', iot_demo_controller_1.iotDemoController.toggleMachine.bind(iot_demo_controller_1.iotDemoController));
router.post('/demo/bundle/advance', iot_demo_controller_1.iotDemoController.advanceBundle.bind(iot_demo_controller_1.iotDemoController));
router.post('/demo/reset', iot_demo_controller_1.iotDemoController.resetDemo.bind(iot_demo_controller_1.iotDemoController));
router.get('/demo/logs', iot_demo_controller_1.iotDemoController.getActivityLogs.bind(iot_demo_controller_1.iotDemoController));
exports.default = router;

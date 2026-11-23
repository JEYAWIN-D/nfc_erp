import { Router } from 'express';
import { IotController } from '../controller/iot.controller';
import { iotDemoController } from '../controller/iot-demo.controller';
import { iotMonitoringController } from '../controller/iot-monitoring.controller';
import { requireAuth } from '../../../middleware/auth.middleware';

const router = Router();
const ctrl = new IotController();

// ==========================================
// 1. HARDWARE INGRESS (No Auth required for edge IoT devices)
// ==========================================
router.post('/tap', ctrl.handleTap.bind(ctrl));
router.post('/scan', ctrl.handleScan.bind(ctrl));
router.post('/signal', iotMonitoringController.handleSignal.bind(iotMonitoringController));
router.post('/command/:commandUuid/ack', iotMonitoringController.acknowledgeCommand.bind(iotMonitoringController));
router.post('/reprocess', ctrl.reprocessPending.bind(ctrl));

// ==========================================
// 2. CENTRAL IOT COMMUNICATION MONITORING
// ==========================================
router.get('/monitoring/commands', requireAuth, iotMonitoringController.getCommands.bind(iotMonitoringController));
router.get('/monitoring/events', requireAuth, iotMonitoringController.getEvents.bind(iotMonitoringController));
router.get('/monitoring/sessions', requireAuth, iotMonitoringController.getOperatorSessions.bind(iotMonitoringController));
router.get('/monitoring/machine-status', requireAuth, iotMonitoringController.getLiveMachineStatus.bind(iotMonitoringController));
router.get('/monitoring/stats', requireAuth, iotMonitoringController.getMonitoringStats.bind(iotMonitoringController));
router.post('/command/:commandUuid/retry', requireAuth, iotMonitoringController.retryCommand.bind(iotMonitoringController));

// ==========================================
// 3. IOT TESTING & DEVICE SIMULATOR SUITE
// ==========================================
router.post('/simulate/device-ack', requireAuth, iotMonitoringController.simulateDeviceAck.bind(iotMonitoringController));
router.post('/simulate/nfc-tap', requireAuth, iotMonitoringController.simulateNfcTap.bind(iotMonitoringController));
router.post('/simulate/bundle-scan', requireAuth, iotMonitoringController.simulateBundleScan.bind(iotMonitoringController));

// ==========================================
// 4. LEGACY / DEMO ENDPOINTS
// ==========================================
router.get('/demo-data/:machineId', ctrl.getDemoData.bind(ctrl));
router.post('/demo-scan/:machineId', ctrl.simulateDemoScan.bind(ctrl));
router.get('/demo/context', iotDemoController.getContext.bind(iotDemoController));
router.post('/demo/worker/toggle', iotDemoController.toggleWorker.bind(iotDemoController));
router.post('/demo/machine/toggle', iotDemoController.toggleMachine.bind(iotDemoController));
router.post('/demo/bundle/advance', iotDemoController.advanceBundle.bind(iotDemoController));
router.post('/demo/reset', iotDemoController.resetDemo.bind(iotDemoController));
router.get('/demo/logs', iotDemoController.getActivityLogs.bind(iotDemoController));

export default router;

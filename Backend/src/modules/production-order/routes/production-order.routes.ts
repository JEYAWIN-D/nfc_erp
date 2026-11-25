import { Router } from "express";
import { ProductionOrderController } from "../controller/production-order.controller";

const router = Router();
const controller = new ProductionOrderController();

router.post("/", controller.create);
router.get("/", controller.findAll);
router.get("/:id", controller.findById);

// Order Traceability & Inline QC
router.get("/:id/traceability", controller.getTraceability);
router.get("/:id/traceability/bundle/:bundleId", controller.getBundleTraceability);
router.post("/:id/qc/session", controller.startQCSession);
router.post("/:id/qc/inspect", controller.submitQCInspection);
router.post("/:id/qc/close-session", controller.closeQCSession);
router.patch("/:id/correction", controller.applyCorrection);

router.put("/:id", controller.update);
router.patch("/:id/status", controller.changeStatus);
router.delete("/:id", controller.delete);

export default router;

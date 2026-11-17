import { Router } from "express";
import { planningController } from "../controller/planning.controller";

const router = Router();

router.get("/dashboard", planningController.getDashboardMetrics);
router.get("/resources", planningController.getResourceAvailability);
router.get("/tasks", planningController.getAllTasks);
router.post("/tasks", planningController.createTask);
router.get("/tasks/:id", planningController.getTaskById);
router.patch("/tasks/:id", planningController.updateTask);
router.delete("/tasks/:id", planningController.deleteTask.bind(planningController));
router.post("/tasks/:id/split", planningController.splitTask.bind(planningController));
router.post("/tasks/:id/transfer", planningController.transferTask.bind(planningController));
router.post("/tasks/:id/complete", planningController.completeTask.bind(planningController));
router.post("/tasks/:id/reopen", planningController.reopenTask.bind(planningController));
router.post("/scheduler/auto/:id", planningController.runAutoScheduler);
router.post("/publish", planningController.publishPlan);
router.get("/history", planningController.getHistory);
router.get("/history/allocations", planningController.getAllocationHistory.bind(planningController));
router.get("/history/order/:orderId", planningController.getAllocationHistory.bind(planningController));
router.get("/operations/:id/bundles", planningController.getOpenBundles.bind(planningController));
router.get("/terminals", planningController.getTerminals.bind(planningController));

export const planningRoutes = router;

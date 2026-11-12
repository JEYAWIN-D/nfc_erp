import { Router } from "express";
import { TerminalController } from "../controller/terminal.controller";
import { requireAuth } from "../../../middleware/auth.middleware";

const router = Router();
const terminalController = new TerminalController();

// Edge terminal heartbeat endpoints (hardware ingress)
router.post("/heartbeat", terminalController.heartbeat);
router.post("/:id/heartbeat", terminalController.heartbeat);

// Administrative CRUD endpoints (authenticated)
router.post("/", requireAuth, terminalController.createTerminal);
router.get("/", requireAuth, terminalController.getAllTerminals);
router.get("/:id", requireAuth, terminalController.getTerminalById);
router.put("/:id", requireAuth, terminalController.updateTerminal);
router.patch("/:id/status", requireAuth, terminalController.changeTerminalStatus);

export default router;

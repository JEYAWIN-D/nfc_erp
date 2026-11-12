"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const terminal_controller_1 = require("../controller/terminal.controller");
const auth_middleware_1 = require("../../../middleware/auth.middleware");
const router = (0, express_1.Router)();
const terminalController = new terminal_controller_1.TerminalController();
// Edge terminal heartbeat endpoints (hardware ingress)
router.post("/heartbeat", terminalController.heartbeat);
router.post("/:id/heartbeat", terminalController.heartbeat);
// Administrative CRUD endpoints (authenticated)
router.post("/", auth_middleware_1.requireAuth, terminalController.createTerminal);
router.get("/", auth_middleware_1.requireAuth, terminalController.getAllTerminals);
router.get("/:id", auth_middleware_1.requireAuth, terminalController.getTerminalById);
router.put("/:id", auth_middleware_1.requireAuth, terminalController.updateTerminal);
router.patch("/:id/status", auth_middleware_1.requireAuth, terminalController.changeTerminalStatus);
exports.default = router;

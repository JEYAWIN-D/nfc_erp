import { Router } from "express";
import { AuthController } from "../controller/auth.controller";
import { requireAuth } from "../../../middleware/auth.middleware";

const router = Router();
const controller = new AuthController();

router.post("/register", controller.register);
router.post("/login", controller.login);
router.get("/me", requireAuth, controller.getMe as any);

export default router;

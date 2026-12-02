import { Router } from "express";
import rateLimit from "express-rate-limit";
import { AuthController } from "../controller/auth.controller";
import { requireAuth, requireRole } from "../../../middleware/auth.middleware";

const router = Router();
const controller = new AuthController();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === "test" ? 1000 : 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: "Too many login attempts. Please try again later." },
});

router.post("/register", requireAuth, requireRole("ADMIN"), controller.register);
router.post("/login", loginLimiter, controller.login);
router.get("/me", requireAuth, controller.getMe as any);

export default router;

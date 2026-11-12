import { Request, Response } from "express";
import { authService } from "../service/auth.service";
import { RegisterSchema, LoginSchema } from "../dto/auth.dto";
import { AuthenticatedRequest } from "../../../middleware/auth.middleware";

export class AuthController {
  async register(req: Request, res: Response) {
    try {
      const validatedData = RegisterSchema.parse(req.body);
      const user = await authService.register(validatedData);
      res.status(201).json({ success: true, data: user });
    } catch (error: any) {
      res.status(400).json({ success: false, error: error.message });
    }
  }

  async login(req: Request, res: Response) {
    try {
      const validatedData = LoginSchema.parse(req.body);
      const result = await authService.login(validatedData);
      res.json({ success: true, data: result });
    } catch (error: any) {
      res.status(401).json({ success: false, error: error.message });
    }
  }

  async getMe(req: AuthenticatedRequest, res: Response) {
    try {
      res.json({ success: true, data: req.user });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  }
}

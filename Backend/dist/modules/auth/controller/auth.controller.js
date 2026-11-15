"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthController = void 0;
const auth_service_1 = require("../service/auth.service");
const auth_dto_1 = require("../dto/auth.dto");
class AuthController {
    async register(req, res) {
        try {
            const validatedData = auth_dto_1.RegisterSchema.parse(req.body);
            const user = await auth_service_1.authService.register(validatedData);
            res.status(201).json({ success: true, data: user });
        }
        catch (error) {
            res.status(400).json({ success: false, error: error.message });
        }
    }
    async login(req, res) {
        try {
            const validatedData = auth_dto_1.LoginSchema.parse(req.body);
            const result = await auth_service_1.authService.login(validatedData);
            res.json({ success: true, data: result });
        }
        catch (error) {
            res.status(401).json({ success: false, error: error.message });
        }
    }
    async getMe(req, res) {
        try {
            res.json({ success: true, data: req.user });
        }
        catch (error) {
            res.status(500).json({ success: false, error: error.message });
        }
    }
}
exports.AuthController = AuthController;

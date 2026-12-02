"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authService = void 0;
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const prisma_1 = __importDefault(require("../../../config/prisma"));
const env_1 = require("../../../config/env");
const JWT_SECRET = (0, env_1.getJwtSecret)();
exports.authService = {
    async register(data) {
        const existing = await prisma_1.default.user.findUnique({ where: { email: data.email } });
        if (existing) {
            throw new Error("User with this email already exists");
        }
        const hashedPassword = await bcryptjs_1.default.hash(data.password, 10);
        const user = await prisma_1.default.user.create({
            data: {
                name: data.name,
                email: data.email,
                password: hashedPassword,
                role: data.role || "USER"
            }
        });
        const { password, ...userWithoutPassword } = user;
        return userWithoutPassword;
    },
    async login(data) {
        const user = await prisma_1.default.user.findUnique({ where: { email: data.email } });
        if (!user) {
            throw new Error("Invalid credentials");
        }
        const isValid = await bcryptjs_1.default.compare(data.password, user.password);
        if (!isValid) {
            throw new Error("Invalid credentials");
        }
        const token = jsonwebtoken_1.default.sign({ userId: user.id, email: user.email, role: user.role, name: user.name }, JWT_SECRET, { expiresIn: "24h" });
        const { password, ...userWithoutPassword } = user;
        return { user: userWithoutPassword, token };
    }
};

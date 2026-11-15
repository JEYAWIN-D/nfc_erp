"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const supertest_1 = __importDefault(require("supertest"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const app_1 = __importDefault(require("./app"));
const prisma_1 = __importDefault(require("./config/prisma"));
const websocket_service_1 = require("./modules/websocket/service/websocket.service");
const JWT_SECRET = process.env.JWT_SECRET || "nfc_super_secret_key_2026";
const validAdminToken = jsonwebtoken_1.default.sign({ userId: 1, email: "admin@factory.com", role: "ADMIN", name: "System Admin" }, JWT_SECRET, { expiresIn: "1h" });
describe("Stage 8: Advanced Fault Tolerance, Resilience & Error Recovery Suite", () => {
    afterAll(async () => {
        await prisma_1.default.$disconnect();
    });
    describe("Database Fault Simulation & Error Middleware Recovery", () => {
        it("TC-ADV-001: Maps Duplicate Record Collision to 409 Conflict", async () => {
            // Attempting to create duplicate department code SEW
            const res = await (0, supertest_1.default)(app_1.default)
                .post("/api/v1/departments")
                .set("Authorization", `Bearer ${validAdminToken}`)
                .send({ code: "SEW", name: "Duplicate Sewing Department" });
            expect(res.status).toBe(409);
            expect(res.body.success).toBe(false);
            expect(res.body.error).toMatch(/already exists|Resource collision/i);
        });
        it("TC-ADV-002: Gracefully handles non-existent entity lookup with 404 without crashing", async () => {
            const res = await (0, supertest_1.default)(app_1.default)
                .get("/api/v1/departments/999999")
                .set("Authorization", `Bearer ${validAdminToken}`);
            expect(res.status).toBe(404);
            expect(res.body.success).toBe(false);
        });
    });
    describe("WebSocket Fault Tolerance & Graceful Degradation", () => {
        it("TC-ADV-003: WebSocket publish does not crash application when socket server is offline", () => {
            expect(() => {
                websocket_service_1.websocketService.publish("TEST_EVENT", { foo: "bar" });
            }).not.toThrow();
            expect(() => {
                websocket_service_1.websocketService.broadcast("TEST_EVENT", { foo: "bar" });
            }).not.toThrow();
        });
    });
    describe("Payload Limits & Input Resilience", () => {
        it("TC-ADV-004: Handles deeply nested or unexpected JSON payloads safely", async () => {
            const res = await (0, supertest_1.default)(app_1.default)
                .post("/api/v1/auth/login")
                .send({
                email: "test@factory.com",
                password: "password",
                unexpectedField: { nested: { array: [1, 2, 3, "extra"] } },
                extraString: "A".repeat(1000),
            });
            expect(res.status).toBe(401);
            expect(res.body.success).toBe(false);
        });
        it("TC-ADV-005: Rejects null and empty payloads gracefully on critical endpoints", async () => {
            const res = await (0, supertest_1.default)(app_1.default)
                .post("/api/v1/iot/scan")
                .send({});
            expect(res.status).toBe(400);
            expect(res.body.success).toBe(false);
        });
        it("TC-ADV-006: Maintains process uptime across sequential invalid operations", async () => {
            const responses = await Promise.all([
                (0, supertest_1.default)(app_1.default)
                    .get("/api/v1/departments/not-a-number")
                    .set("Authorization", `Bearer ${validAdminToken}`),
                (0, supertest_1.default)(app_1.default).post("/api/v1/attendance/tap").send({}),
                (0, supertest_1.default)(app_1.default).get("/health"),
            ]);
            expect(responses[0].status).toBe(400);
            expect(responses[1].status).toBe(400);
            expect(responses[2].status).toBe(200); // Health probe remains completely healthy
        });
    });
});

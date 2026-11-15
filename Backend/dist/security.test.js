"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const supertest_1 = __importDefault(require("supertest"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const app_1 = __importDefault(require("./app"));
const JWT_SECRET = process.env.JWT_SECRET || "nfc_super_secret_key_2026";
describe("Stage 3: Cybersecurity & OWASP Vulnerability Verification Suite", () => {
    const validAdminToken = jsonwebtoken_1.default.sign({ userId: 1, email: "admin@factory.com", role: "ADMIN", name: "System Admin" }, JWT_SECRET, { expiresIn: "1h" });
    const validWorkerToken = jsonwebtoken_1.default.sign({ userId: 2, email: "worker@factory.com", role: "WORKER", name: "Floor Operator" }, JWT_SECRET, { expiresIn: "1h" });
    const expiredToken = jsonwebtoken_1.default.sign({ userId: 1, email: "admin@factory.com", role: "ADMIN", name: "System Admin" }, JWT_SECRET, { expiresIn: "-10s" } // already expired
    );
    const forgedToken = jsonwebtoken_1.default.sign({ userId: 1, email: "admin@factory.com", role: "ADMIN", name: "System Admin" }, "wrong_secret_attack_key_12345", { expiresIn: "1h" });
    describe("A01: Broken Access Control & Authentication Verification", () => {
        it("TC-SEC-01: Blocks unauthenticated access to /api/v1/departments with 401", async () => {
            const res = await (0, supertest_1.default)(app_1.default).get("/api/v1/departments");
            expect(res.status).toBe(401);
            expect(res.body.success).toBe(false);
            expect(res.body.error).toMatch(/Unauthorized/i);
        });
        it("TC-SEC-02: Blocks unauthenticated access to /api/v1/workers with 401", async () => {
            const res = await (0, supertest_1.default)(app_1.default).get("/api/v1/workers");
            expect(res.status).toBe(401);
            expect(res.body.success).toBe(false);
        });
        it("TC-SEC-03: Blocks unauthenticated access to /api/v1/planning/dashboard with 401", async () => {
            const res = await (0, supertest_1.default)(app_1.default).get("/api/v1/planning/dashboard");
            expect(res.status).toBe(401);
            expect(res.body.success).toBe(false);
        });
        it("TC-SEC-04: Rejects forged signature token with 401", async () => {
            const res = await (0, supertest_1.default)(app_1.default)
                .get("/api/v1/departments")
                .set("Authorization", `Bearer ${forgedToken}`);
            expect(res.status).toBe(401);
            expect(res.body.error).toMatch(/Invalid or expired token/i);
        });
        it("TC-SEC-05: Rejects expired token with 401", async () => {
            const res = await (0, supertest_1.default)(app_1.default)
                .get("/api/v1/departments")
                .set("Authorization", `Bearer ${expiredToken}`);
            expect(res.status).toBe(401);
            expect(res.body.error).toMatch(/Invalid or expired token/i);
        });
        it("TC-SEC-06: Allows valid authenticated JWT Bearer token", async () => {
            const res = await (0, supertest_1.default)(app_1.default)
                .get("/api/v1/auth/me")
                .set("Authorization", `Bearer ${validAdminToken}`);
            expect(res.status).toBe(200);
            expect(res.body.success).toBe(true);
            expect(res.body.data.email).toBe("admin@factory.com");
            expect(res.body.data.role).toBe("ADMIN");
        });
    });
    describe("A05: Security Headers & CORS Verification", () => {
        it("TC-SEC-07: Injects Helmet defense headers", async () => {
            const res = await (0, supertest_1.default)(app_1.default).get("/health");
            expect(res.status).toBe(200);
            expect(res.headers["x-content-type-options"]).toBe("nosniff");
            expect(res.headers["x-frame-options"]).toBe("SAMEORIGIN");
        });
        it("TC-SEC-08: Rejects untrusted foreign origins via CORS policy", async () => {
            const res = await (0, supertest_1.default)(app_1.default)
                .get("/health")
                .set("Origin", "http://malicious-attacker-domain.org");
            // App CORS returns an error or omits access-control-allow-origin
            expect(res.headers["access-control-allow-origin"]).toBeUndefined();
        });
        it("TC-SEC-09: Permits whitelisted frontend origin", async () => {
            const res = await (0, supertest_1.default)(app_1.default)
                .get("/health")
                .set("Origin", "http://localhost:5173");
            expect(res.headers["access-control-allow-origin"]).toBe("http://localhost:5173");
        });
    });
    describe("Hardware Edge Ingress Continuity", () => {
        it("TC-SEC-10: Terminal heartbeat accepts hardware ingress without user token", async () => {
            const res = await (0, supertest_1.default)(app_1.default)
                .post("/api/v1/terminals/heartbeat")
                .send({ terminalId: 999999, status: "ACTIVE" });
            // Should not be 401 Unauthorized (it processes terminal heartbeat)
            expect(res.status).not.toBe(401);
        });
        it("TC-SEC-11: Attendance tap accepts hardware ingress without user token", async () => {
            const res = await (0, supertest_1.default)(app_1.default)
                .post("/api/v1/attendance/tap")
                .send({ rfidCardNumber: "INVALID_CARD_999", terminalId: 1 });
            // Should process attendance business logic (404/400 for bad card), NOT 401 Unauthorized
            expect(res.status).not.toBe(401);
        });
    });
    describe("Input Validation & Defense Against Injection", () => {
        it("TC-SEC-12: Blocks invalid login payloads failing Zod schema", async () => {
            const res = await (0, supertest_1.default)(app_1.default)
                .post("/api/v1/auth/login")
                .send({ email: "not-an-email", password: "" });
            expect(res.status).toBe(401);
            expect(res.body.success).toBe(false);
        });
    });
});

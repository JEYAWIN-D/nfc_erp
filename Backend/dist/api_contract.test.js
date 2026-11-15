"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const supertest_1 = __importDefault(require("supertest"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const app_1 = __importDefault(require("./app"));
const prisma_1 = __importDefault(require("./config/prisma"));
const JWT_SECRET = process.env.JWT_SECRET || "nfc_super_secret_key_2026";
describe("Stage 5: API Surface, Contract & Schema Validation Suite", () => {
    afterAll(async () => {
        await prisma_1.default.$disconnect();
    });
    const validAdminToken = jsonwebtoken_1.default.sign({ userId: 1, email: "admin@factory.com", role: "ADMIN", name: "System Admin" }, JWT_SECRET, { expiresIn: "1h" });
    describe("HTTP Status Code & Contract Compliance", () => {
        it("TC-API-001: Returns 200 OK with standardized envelope on health probe", async () => {
            const res = await (0, supertest_1.default)(app_1.default).get("/health");
            expect(res.status).toBe(200);
            expect(res.headers["content-type"]).toMatch(/application\/json/);
            expect(res.body).toHaveProperty("status", "healthy");
            expect(res.body).toHaveProperty("timestamp");
        });
        it("TC-API-002: Returns 200 OK with standardized data envelope for authenticated list queries", async () => {
            const res = await (0, supertest_1.default)(app_1.default)
                .get("/api/v1/departments")
                .set("Authorization", `Bearer ${validAdminToken}`);
            expect(res.status).toBe(200);
            expect(res.body).toHaveProperty("success", true);
            expect(res.body).toHaveProperty("data");
            expect(Array.isArray(res.body.data)).toBe(true);
        });
        it("TC-API-003: Returns 400 Bad Request on invalid numeric URL param (/departments/abc)", async () => {
            const res = await (0, supertest_1.default)(app_1.default)
                .get("/api/v1/departments/invalid-id-string")
                .set("Authorization", `Bearer ${validAdminToken}`);
            expect(res.status).toBe(400);
            expect(res.body.success).toBe(false);
            expect(res.body.message).toMatch(/Invalid department ID/i);
        });
        it("TC-API-004: Returns 404 Not Found on non-existent entity (/departments/999999)", async () => {
            const res = await (0, supertest_1.default)(app_1.default)
                .get("/api/v1/departments/999999")
                .set("Authorization", `Bearer ${validAdminToken}`);
            expect(res.status).toBe(404);
            expect(res.body.success).toBe(false);
            expect(res.body.message).toMatch(/not found/i);
        });
        it("TC-API-005: Returns 400 Bad Request with Zod validation details on malformed POST payload", async () => {
            const res = await (0, supertest_1.default)(app_1.default)
                .post("/api/v1/departments")
                .set("Authorization", `Bearer ${validAdminToken}`)
                .send({}); // Missing required 'code' and 'name'
            expect(res.status).toBe(400);
            expect(res.body.success).toBe(false);
            expect(res.body.message).toMatch(/Validation failed/i);
            expect(res.body).toHaveProperty("errors");
        });
        it("TC-API-006: Returns 401 Unauthorized when Authorization header is absent", async () => {
            const res = await (0, supertest_1.default)(app_1.default).get("/api/v1/workers");
            expect(res.status).toBe(401);
            expect(res.body.success).toBe(false);
            expect(res.body.error).toMatch(/Unauthorized/i);
        });
        it("TC-API-007: Returns 404 Not Found on unknown API routes", async () => {
            const res = await (0, supertest_1.default)(app_1.default)
                .get("/api/v1/non-existent-module-path")
                .set("Authorization", `Bearer ${validAdminToken}`);
            expect(res.status).toBe(404);
        });
        it("TC-API-008: Validates JSON Content-Type and rejects non-JSON body on JSON endpoints", async () => {
            const res = await (0, supertest_1.default)(app_1.default)
                .post("/api/v1/departments")
                .set("Authorization", `Bearer ${validAdminToken}`)
                .set("Content-Type", "text/plain")
                .send("plain text data");
            // Express body-parser parses text as empty body or 400
            expect(res.status).toBe(400);
        });
    });
    describe("Pagination & Query Parameter Boundary Handling", () => {
        it("TC-API-009: Handles pagination limits cleanly without process crash", async () => {
            const res = await (0, supertest_1.default)(app_1.default)
                .get("/api/v1/machines?limit=10&page=1")
                .set("Authorization", `Bearer ${validAdminToken}`);
            expect(res.status).toBe(200);
            expect(res.body.success).toBe(true);
            expect(res.body).toHaveProperty("data");
        });
        it("TC-API-010: Handles large limit query parameter safely", async () => {
            const res = await (0, supertest_1.default)(app_1.default)
                .get("/api/v1/machines?limit=2000")
                .set("Authorization", `Bearer ${validAdminToken}`);
            expect(res.status).toBe(200);
            expect(res.body.success).toBe(true);
        });
    });
});

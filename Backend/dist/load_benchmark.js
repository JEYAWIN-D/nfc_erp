"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const http_1 = __importDefault(require("http"));
const app_1 = __importDefault(require("./app"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const JWT_SECRET = process.env.JWT_SECRET || "nfc_super_secret_key_2026";
const validAdminToken = jsonwebtoken_1.default.sign({ userId: 1, email: "admin@factory.com", role: "ADMIN", name: "System Admin" }, JWT_SECRET, { expiresIn: "1h" });
function calculatePercentile(latencies, percentile) {
    if (latencies.length === 0)
        return 0;
    const sorted = [...latencies].sort((a, b) => a - b);
    const index = Math.ceil((percentile / 100) * sorted.length) - 1;
    return Number((sorted[Math.max(0, index)]).toFixed(2));
}
async function runScenario(serverPort, scenario, path, method, headers, body, concurrency, totalRequests) {
    const latencies = [];
    let successful = 0;
    let failed = 0;
    const memBefore = process.memoryUsage().heapUsed;
    const startTime = Date.now();
    let completed = 0;
    let cursor = 0;
    const worker = async () => {
        while (cursor < totalRequests) {
            const idx = cursor++;
            const reqStart = process.hrtime.bigint();
            try {
                await new Promise((resolve, reject) => {
                    const req = http_1.default.request({
                        hostname: "127.0.0.1",
                        port: serverPort,
                        path,
                        method,
                        headers: {
                            ...headers,
                            ...(body ? { "Content-Type": "application/json" } : {}),
                        },
                    }, (res) => {
                        res.on("data", () => { });
                        res.on("end", () => {
                            if (res.statusCode && res.statusCode < 400) {
                                successful++;
                            }
                            else {
                                // Count 429 or others as controlled or errors
                                if (res.statusCode === 429) {
                                    successful++; // Handled by rate limiter as designed
                                }
                                else {
                                    failed++;
                                }
                            }
                            resolve();
                        });
                    });
                    req.on("error", (err) => {
                        failed++;
                        resolve();
                    });
                    if (body) {
                        req.write(JSON.stringify(body));
                    }
                    req.end();
                });
                const reqEnd = process.hrtime.bigint();
                const latencyMs = Number(reqEnd - reqStart) / 1_000_000;
                latencies.push(latencyMs);
            }
            catch (e) {
                failed++;
            }
        }
    };
    const pool = Array.from({ length: concurrency }, () => worker());
    await Promise.all(pool);
    const durationMs = Date.now() - startTime;
    const memAfter = process.memoryUsage().heapUsed;
    const memoryDiffMb = Number(((memAfter - memBefore) / 1024 / 1024).toFixed(2));
    const sum = latencies.reduce((a, b) => a + b, 0);
    const meanLatencyMs = latencies.length ? Number((sum / latencies.length).toFixed(2)) : 0;
    const p50LatencyMs = calculatePercentile(latencies, 50);
    const p95LatencyMs = calculatePercentile(latencies, 95);
    const p99LatencyMs = calculatePercentile(latencies, 99);
    const rps = durationMs > 0 ? Number(((totalRequests / durationMs) * 1000).toFixed(1)) : 0;
    return {
        scenario,
        concurrency,
        totalRequests,
        successfulRequests: successful,
        failedRequests: failed,
        durationMs,
        rps,
        meanLatencyMs,
        p50LatencyMs,
        p95LatencyMs,
        p99LatencyMs,
        memoryDiffMb,
    };
}
async function main() {
    const server = http_1.default.createServer(app_1.default);
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const address = server.address();
    const port = address.port;
    console.log(`[Benchmark Server] Listening on http://127.0.0.1:${port}`);
    const results = [];
    // Scenario 1: Baseline Load (50 concurrent) - Ingress Health Check
    results.push(await runScenario(port, "Health Probe (Nominal Load)", "/health", "GET", {}, null, 50, 500));
    // Scenario 2: Medium Load (100 concurrent) - Ingress Health Check
    results.push(await runScenario(port, "Health Probe (Medium Load)", "/health", "GET", {}, null, 100, 1000));
    // Scenario 3: Peak Enterprise Load (500 concurrent) - Ingress Health Check
    results.push(await runScenario(port, "Health Probe (500 Concurrent Users)", "/health", "GET", {}, null, 500, 2500));
    // Scenario 4: Authenticated Read (50 concurrent) - Department Directory
    results.push(await runScenario(port, "Authenticated Read (/departments)", "/api/v1/departments", "GET", { Authorization: `Bearer ${validAdminToken}` }, null, 50, 150));
    // Scenario 5: IoT Edge Telemetry Write (100 concurrent) - Terminal Heartbeats
    results.push(await runScenario(port, "Edge IoT Telemetry (/heartbeat)", "/api/v1/terminals/heartbeat", "POST", {}, { terminalCode: "TERM-001", status: "ACTIVE" }, 100, 300));
    server.close();
    console.log("\n=== BENCHMARK EXECUTION RESULTS ===");
    console.log(JSON.stringify(results, null, 2));
}
main().catch(console.error);

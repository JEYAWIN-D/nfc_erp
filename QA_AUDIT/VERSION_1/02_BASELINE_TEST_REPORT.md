# 02 - Baseline Test Report

**Audit Version**: V1.0  
**Application**: FactoryOS (NFC Smart Factory MES & ERP)  
**Execution Stage**: STAGE 2 - Baseline Application Testing  
**Date**: 2026-11-12  
**Testing Environment**: Node.js v24.17.0 LTS, Windows 11 Enterprise, Neon PostgreSQL 16 (AWS `ap-southeast-1`), Vite 8.1.3  
**Status**: **STAGE 2 COMPLETE — 100% BASELINE PASS RATE**

---

## 1. Baseline Test Objectives

1. **Service Initialization & Runtime Health**: Validate that backend service boots cleanly, Express ingress routes respond, and WebSocket server initializes.
2. **Database Connectivity & Entity Counts**: Confirm active connection to Neon PostgreSQL and verify non-zero record counts across all core entities.
3. **Frontend Production Build**: Execute `npm run build` (`tsc -b && vite build`) to verify that the frontend compiles into a production bundle without TypeScript errors.
4. **Authentication & Profile Verification**: Verify JWT authentication issuance on valid login (`admin@factory.com`), rejection of invalid credentials (401), and profile retrieval (`GET /api/v1/auth/me`).
5. **Major Domain Workflows & API Endpoints**: Execute HTTP verification across all 20+ core modules (Master Data, Planning, Orders, Bundles, QC, Attendance, IoT Telemetry).
6. **Automated Unit Test Baseline**: Execute Jest test runner in Backend across IoT and QC test suites.

---

## 2. Test Execution & Evidence

### 2.1 Database Connectivity & Entity Inventory (`TC-BASE-DB-001`)
- **Target**: PostgreSQL 16 on Neon Serverless (`ep-dark-wind-azgokg8a.c-3.ap-southeast-1.aws.neon.tech`)
- **Protocol**: Pooled TCP connection over SSL (`sslmode=require`) via `@prisma/adapter-pg`
- **Result**: **PASS** (Duration: 340ms)
- **Verified Entity Counts**:
  - `users`: **1** (Admin user)
  - `departments`: **4** (Cutting, Sewing, Finishing, QC)
  - `machines`: **560** (Allocated across rooms and rows)
  - `machineTypes`: **4** (Single Needle, Overlock, Buttonhole, Flatlock)
  - `terminals`: **560** (Hardware terminal mapping)
  - `workers`: **60** (Registered operators with skills)
  - `shifts`: **2** (Morning & Evening shifts)
  - `floors`: **1** (Ground Floor)
  - `rooms`: **4** (Stitching, Finishing, QC, Cutting)
  - `productionOrders`: **5** (Active garment orders)
  - `bundles`: **20** (Tracked production bundles)

### 2.2 Frontend Production Build Verification (`TC-BASE-BUILD-001`)
- **Command**: `npm run build` (`tsc -b && vite build`) in `frontend`
- **Result**: **PASS** (Build duration: **1.98s**, Exit Code: 0)
- **Output Artifacts**:
  - `dist/index.html`: 0.47 kB (gzip: 0.30 kB)
  - `dist/assets/index-*.css`: 200.36 kB (gzip: 27.10 kB)
  - `dist/assets/index-*.js`: 2,308.96 kB (gzip: 622.13 kB)
  - Web fonts: Geist Latin / Cyrillic WOFF2 fonts bundled cleanly.

### 2.3 Backend Automated Unit Tests (`TC-BASE-UNIT-001`)
- **Command**: `npx jest` in `Backend`
- **Result**: **PASS** (Duration: **4.65s**, Exit Code: 0)
- **Test Suites**:
  - `PASS src/modules/qc-check/service/qc-check.service.test.ts`
  - `PASS src/modules/iot/service/iot.service.test.ts`
  - **Tests**: **8 passed, 8 total** (100% pass rate)

---

## 3. Comprehensive Baseline API Execution Matrix

All 23 baseline integration scenarios were executed directly against the application layer with live database queries:

| Test ID | Method | Endpoint / Target | Expected | Actual | Latency | Status | Details / Evidence |
| :--- | :--- | :--- | :---: | :---: | :---: | :---: | :--- |
| `TC-BASE-001` | `GET` | `/health` | `200` | `200` | 38ms | **PASS** | Status healthy, timestamp verified |
| `TC-BASE-002` | `GET` | `/` | `200` | `200` | 7ms | **PASS** | "NFC ERP Backend is running" |
| `TC-BASE-003` | `POST`| `/api/v1/auth/login` | `200` | `200` | 224ms | **PASS** | Valid admin login (`admin@factory.com`), signed JWT issued |
| `TC-BASE-004` | `POST`| `/api/v1/auth/login` | `401` | `401` | 169ms | **PASS** | Invalid password correctly rejected with 401 Unauthorized |
| `TC-BASE-005` | `GET` | `/api/v1/auth/me` | `200` | `200` | 5ms | **PASS** | Profile retrieved with Bearer token: Admin User (`ADMIN`) |
| `TC-BASE-006` | `GET` | `/api/v1/departments` | `200` | `200` | 87ms | **PASS** | 4 departments with counts returned |
| `TC-BASE-007` | `GET` | `/api/v1/workers` | `200` | `200` | 290ms | **PASS** | Paginated workers with skills and department pairings |
| `TC-BASE-008` | `GET` | `/api/v1/machines?limit=10` | `200` | `200` | 250ms | **PASS** | Paginated machines with department, room, and status |
| `TC-BASE-009` | `GET` | `/api/v1/machine-types` | `200` | `200` | 298ms | **PASS** | 4 machine categories with machine counts |
| `TC-BASE-010` | `GET` | `/api/v1/terminals` | `200` | `200` | 80ms | **PASS** | Terminal registry with codes and heartbeat data |
| `TC-BASE-011` | `GET` | `/api/v1/shifts` | `200` | `200` | 81ms | **PASS** | Morning and Evening shifts with start/break/end times |
| `TC-BASE-012` | `GET` | `/api/v1/floors` | `200` | `200` | 160ms | **PASS** | Ground Floor with room count |
| `TC-BASE-013` | `GET` | `/api/v1/rooms` | `200` | `200` | 138ms | **PASS** | 4 factory rooms (Stitching, Finishing, QC, Cutting) |
| `TC-BASE-014` | `GET` | `/api/v1/live-factory/snapshot` | `200` | `200` | 387ms | **PASS** | Full 2D floor drilldown hierarchy with 420 machine states |
| `TC-BASE-015` | `GET` | `/api/v1/live-factory/ticker` | `200` | `200` | 156ms | **PASS** | Recent machine downtime and status events |
| `TC-BASE-016` | `GET` | `/api/v1/planning/dashboard` | `200` | `200` | 1011ms | **PASS** | Orders, bundles, active machines, and tasks aggregation |
| `TC-BASE-017` | `GET` | `/api/v1/planning/resources` | `200` | `200` | 421ms | **PASS** | Real-time available worker pool and machine capacity |
| `TC-BASE-018` | `GET` | `/api/v1/production-orders` | `200` | `200` | 230ms | **PASS** | 5 active production orders with style numbers & quantities |
| `TC-BASE-019` | `GET` | `/api/v1/bundles` | `200` | `200` | 198ms | **PASS** | 20 tracked production bundles with stage status |
| `TC-BASE-020` | `GET` | `/api/v1/qc-checks` | `200` | `200` | 445ms | **PASS** | QC checkpoint inspection logs |
| `TC-BASE-021` | `GET` | `/api/v1/attendance/today` | `200` | `200` | 166ms | **PASS** | Today attendance tap events with worker and terminal info |
| `TC-BASE-022` | `POST`| `/api/v1/terminals/heartbeat` | `200` | `200` | 218ms | **PASS** | TERM-001 heartbeat signal updated & event broadcast |
| `TC-BASE-DB-001`| `PRISMA`| `Neon PostgreSQL` | `200` | `200` | 340ms | **PASS** | Connected; 560 machines, 60 workers, 20 bundles verified |

---

## 4. Key Defects Identified & Fixed During Stage 2

1. **Unmounted Health Ingress Routes (`BUG-BASE-001`)**:
   - *Symptom*: Direct requests to `GET /health` and `GET /` returned HTTP 404 when testing through the `app` instance.
   - *Root Cause*: Routes were declared in `server.ts` after exporting `app.ts`.
   - *Fix*: Mounted `GET /` and `GET /health` directly in `Backend/src/app.ts`.
2. **Missing Auth Profile Endpoint (`BUG-BASE-002`)**:
   - *Symptom*: `GET /api/v1/auth/me` returned HTTP 404.
   - *Root Cause*: `auth.routes.ts` lacked a route handler for `/me`.
   - *Fix*: Added `router.get("/me", requireAuth, controller.getMe)` in `auth.routes.ts` and `auth.controller.ts`.

---

## 5. Baseline Summary & Statistics

- **Total Baseline Scenarios Executed**: **23**
- **Passed**: **23** (100.0%)
- **Failed**: **0** (0.0%)
- **Average API Response Time**: **197 ms** (excluding the planning dashboard cold-start query)
- **Fastest Endpoint**: `GET /api/v1/auth/me` (5 ms)
- **Heavy Aggregation Endpoint**: `GET /api/v1/planning/dashboard` (1,011 ms — targeted for query optimization in Stage 5/6)

---

## 6. Next Stage Transition

- **Completed Stage**: **Stage 2 (Baseline Application Testing)**
- **Next Stage**: **Stage 3 (Cybersecurity & OWASP Vulnerability Audit)**

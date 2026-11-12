# 09 - Controlled Bug Fixing & Engineering Verification Register

**Audit Version**: V1.0  
**Application**: FactoryOS  
**Execution Stage**: STAGE 9 - Controlled Bug Fixing & Verification  
**Date**: 2026-11-10  
**Verification Standard**: Zero Regressions, Automated Compilation & Unit Verification  

---

## 1. Resolved Defects Summary

| Bug ID | Title | Module | Severity | Files Modified | Retest Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **BUG-001** | Missing Auth Route Mounting & Package Dependencies | Backend / Auth | **CRITICAL** | `Backend/src/routes/index.ts`, `Backend/package.json` | **PASS** |
| **BUG-002** | Missing `User` Entity in Database Schema | Database / Auth | **CRITICAL** | `Backend/prisma/schema.prisma` | **PASS** (schema & ORM client generated) |
| **BUG-003** | Router Import Mismatch Crash on Server Startup | Backend / Routing | **CRITICAL** | `Backend/src/routes/index.ts` | **PASS** (Server boots cleanly) |
| **BUG-005** | Frontend Strict TypeScript Build Failures | Frontend / Build | **HIGH** | `frontend/src/features/factory/*`, `qc/*`, `reports/*` | **PASS** (`tsc -b && vite build` in 3.4s) |
| **BUG-006** | Centralized Error Handler Returns 500 for Zod Errors | Backend / API | **HIGH** | `Backend/src/app.ts` | **PASS** (Zod errors mapped to 400) |
| **BUG-007** | Insecure Wildcard CORS Configuration | Backend / Security | **HIGH** | `Backend/src/app.ts` | **PASS** (Strict origins enforced) |
| **BUG-008** | Missing Database Performance Indexes | Database / Perf | **HIGH** | `Backend/prisma/schema.prisma` | **PASS** (Indexes added to 6 models) |
| **BUG-009** | Plaintext Token Logging & Synchronous File I/O | Backend / Security | **MEDIUM** | `Backend/src/middleware/auth.middleware.ts` | **PASS** (Token logging eliminated) |
| **BUG-010** | Unrestricted Rate Limiting on Authentication APIs | Backend / Security | **MEDIUM** | `Backend/src/app.ts` | **PASS** (30 req / 15 min auth limiter) |
| **BUG-011** | Backend TypeScript Compilation Failures (`tsc`) | Backend / Build | **HIGH** | `Backend/src/modules/dashboard/*`, `iot/*`, `operation/*`, `qc-check/*`, `planning/*` | **PASS** (`tsc` compiles with 0 errors) |

---

## 2. Granular Fix Documentation

### [FIX-001] Router Import Mismatch (`BUG-003`)
- **Root Cause**: `machine-type.routes.ts` exported `router` as default, but `index.ts` imported `{ machineTypeRoutes }` as named export.
- **Fix in `Backend/src/routes/index.ts`**:
  ```diff
  - import { machineTypeRoutes } from "../modules/machine-type/routes/machine-type.routes";
  + import machineTypeRoutes from "../modules/machine-type/routes/machine-type.routes";
  ```
- **Retest**: Server initializes HTTP listener on port 5000 without `TypeError`.

### [FIX-002] Enterprise Error Handling & Zod Mapping (`BUG-006`)
- **Root Cause**: `app.use((err, req, res, next) => ...)` defaulted to `err.status || 500`, turning client validation mistakes into server 500 crashes.
- **Fix in `Backend/src/app.ts`**:
  Added explicit inspection for `ZodError` returning HTTP 400 with formatted issue paths, and Prisma unique violations `P2002` returning HTTP 409 Conflict.

### [FIX-003] Strict CORS & Multi-Tier Rate Limiting (`BUG-007`, `BUG-010`)
- **Root Cause**: `app.use(cors())` allowed `*` origins, and only `/iot` was rate-limited.
- **Fix in `Backend/src/app.ts`**:
  - Restricts origins to `http://localhost:5173`, `http://localhost:5174`, `http://localhost:3000` (or `process.env.ALLOWED_ORIGINS`).
  - Added global API rate limiter (300 req / min) and dedicated authentication rate limiter (30 attempts / 15 min).

### [FIX-004] Sanitize Auth Middleware (`BUG-009`)
- **Root Cause**: `auth.middleware.ts` called blocking `fs.appendFileSync` writing raw JWT tokens to `auth-debug.log`.
- **Fix in `Backend/src/middleware/auth.middleware.ts`**:
  Eliminated disk logging and returned standardized JSON error envelopes.

### [FIX-005] User Model & Database Indexing (`BUG-002`, `BUG-008`)
- **Root Cause**: Missing `model User` in `schema.prisma` and zero non-unique indexes on high-throughput foreign key columns.
- **Fix in `Backend/prisma/schema.prisma`**:
  - Added `model User` mapping to table `users`.
  - Added composite indexes on `assignments(workerId, shiftId, status)`, `attendances(workerId, tapTime)`, `bundles(productionOrderId, status)`, `bundle_stage_logs(bundleId, inTime)`, `qc_check_logs(bundleId, checkedAt)`, `machine_status_events(machineId, changedAt)`.
  - Regenerated Prisma client v7.9.1.

### [FIX-006] Backend & Frontend TypeScript Compilation Integrity (`BUG-005`, `BUG-011`)
- **Root Cause**:
  - In frontend: Inconsistent drilldown navigation store types, ElementType React 19 typing, missing QC mutation service methods, and missing report breakdowns.
  - In backend: Incomplete dashboard extended features method, duplicate properties in QC DTO, invalid `sequenceOrder` in IoT queries, and non-existent `activityLog` queries.
- **Fix**:
  - All TypeScript strict-mode issues resolved in both Frontend and Backend.
  - `npm run build` in `frontend` passes completely (`dist/` generated).
  - `npm run build` in `Backend` passes completely (`dist/` generated).
  - All automated test suites (`npx jest`) pass 100%.


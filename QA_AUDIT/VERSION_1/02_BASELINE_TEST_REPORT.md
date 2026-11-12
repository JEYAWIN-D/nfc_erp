# 02 - Baseline Test Report

**Audit Version**: V1.0  
**Application**: FactoryOS  
**Execution Stage**: STAGE 2 - Baseline Testing  
**Date**: 2026-11-10  
**Testing Environment**: Node.js v24.17.0, Windows 11, PostgreSQL / Neon DB, Vite 8.1.3  

---

## 1. Baseline Test Objectives

1. Validate backend service initialization and WebSocket listener readiness.
2. Validate frontend development server booting and asset serving.
3. Validate production build compilation (`npm run build`).
4. Validate database connection and ORM client generation.
5. Validate baseline test suite execution (`jest`).
6. Record all immediate runtime, syntax, and operational defects.

---

## 2. Test Execution & Evidence

### 2.1 Backend Server Boot
- **Command**: `npx tsx src/server.ts` in `Backend`
- **Output**:
  ```text
  ◇ injected env (3) from .env
  WebSocket Server initialized.
  Server running on port 5000
  ```
- **Evaluation**: **PASS** (after applying `BUG-003` import fix).

### 2.2 Frontend Dev Server Boot
- **Command**: `npm run dev` in `frontend`
- **Output**:
  ```text
  VITE v8.1.3  ready in 639 ms
  ➜  Local:   http://localhost:5173/
  ```
- **Evaluation**: **PASS**. Development server mounts cleanly and provides instant HMR.

### 2.3 Frontend Production Build
- **Command**: `npm run build` (`tsc -b && vite build`) in `frontend`
- **Result**: **FAILED** (Exit code 1).
- **Errors Identified**:
  1. `src/features/factory/components/drill-down/Breadcrumb.tsx(3,33)`: Cannot find module `'../store/factory.store'`.
  2. `src/features/factory/components/drilldown/*.tsx`: Missing properties on `FactoryStore` (`navigateLevel`, `currentLevel`, `selectedFacility`, `selectedFloor`, etc.).
  3. `src/features/factory/hooks/useFactoryData.ts(185,9)`: Type mismatch where `Bundle` interface requires `styleCode`, `totalPieces`, `completedPieces`, `progress`.
  4. `src/features/planning/components/AllocationWizardModal.tsx(336,32)`: Properties `rowsCount` and `machinesPerRow` not defined on `FactoryRoom`.
  5. `src/features/qc/hooks/useQCMutations.ts(3,15)`: Missing exports `CreateQCRequest` and `UpdateQCRequest` in `qc.types`.
  6. `src/features/reports/hooks/useReportsData.ts(33,29)`: Missing property `getQCBreakdown` on report service.
- **Evaluation**: **FAIL** (`BUG-005`). Must be fixed so the application can be built for production deployment.

### 2.4 Database ORM Generation
- **Command**: `npm run prisma:generate` in `Backend`
- **Output**:
  ```text
  ✔ Generated Prisma Client (v7.9.1) to .\node_modules\@prisma\client in 518ms
  ```
- **Evaluation**: **PASS**. Client generates without schema syntax violations.

### 2.5 Backend Automated Tests
- **Command**: `npx jest` in `Backend`
- **Output**:
  ```text
  PASS src/modules/qc-check/service/qc-check.service.test.ts (5.195 s)
  PASS src/modules/iot/service/iot.service.test.ts (6.094 s)

  Test Suites: 2 passed, 2 total
  Tests:       8 passed, 8 total
  Snapshots:   0 total
  Time:        7.59 s
  ```
- **Evaluation**: **PASS**. 8 unit tests passed for IoT and QC modules.

---

## 3. Baseline Summary Matrix

| Test ID | Scenario | Target | Result | Defect Reference |
| :--- | :--- | :--- | :--- | :--- |
| `TC-BASE-001` | Backend Server Startup | Port 5000 | **PASS** | Fixed by `BUG-003` |
| `TC-BASE-002` | Frontend Dev Server | Port 5173 | **PASS** | Working |
| `TC-BASE-003` | Frontend Production Build | `dist/` bundle | **FAIL** | `BUG-005` (TypeScript errors) |
| `TC-BASE-004` | Prisma Client Generation | `@prisma/client` | **PASS** | Working |
| `TC-BASE-005` | Backend Unit Test Suite | Jest runner | **PASS** | 8/8 Passed |
| `TC-BASE-006` | Backend Auth Endpoints | `/auth/login` | **FAIL** | `BUG-001` (Orphaned route) |
| `TC-BASE-007` | Database User Model | `model User` | **FAIL** | `BUG-002` (Missing model) |

---

## 4. Next Stage Transition
- **Completed**: Stage 2 (Baseline Testing)
- **Next Stage**: Stage 3 (Security & Vulnerability Audit)


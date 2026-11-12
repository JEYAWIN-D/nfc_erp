# 01 - Architecture Audit & Discovery Report

**Audit Version**: V1.0  
**Application**: FactoryOS (NFC Smart Factory ERP)  
**Standard**: Enterprise Software Engineering & Architecture Quality Review  
**Date**: 2026-11-10  
**Author**: Lead Architecture & QA Engineering Team  

---

## 1. Executive Architecture Summary

FactoryOS is an integrated Smart Factory Manufacturing Execution System (MES) and ERP designed for apparel/garment manufacturing floors. It bridges hardware terminal scans (RFID/NFC/Barcode) and IoT telemetry with floor visualization (3D three.js layout), bundle tracking, worker shift allocation, and quality control checkpoints.

```text
                               +--------------------------------------------+
                               |              Frontend Client               |
                               |    React 19 + TypeScript + Vite + Tailwind  |
                               |  Zustand Stores + TanStack Query + Three.js |
                               +--------------------------------------------+
                                             |                ^
                               HTTP/REST API |                | WebSocket (Socket.IO)
                             (Axios Client)  |                | Real-Time Broadcasts
                                             v                |
                               +--------------------------------------------+
                               |            Backend Application             |
                               |          Node.js 24 + Express 5            |
                               |   TypeScript + Zod + Helmet + Socket.IO    |
                               +--------------------------------------------+
                                             |
                                  SQL Queries| (Prisma Client + pg Pool)
                                             v
                               +--------------------------------------------+
                               |             Database Tier                  |
                               |          PostgreSQL 16 (Neon DB)           |
                               |           23 Relational Tables             |
                               +--------------------------------------------+
```

---

## 2. Actual Technology Stack Inventory

| Tier | Component | Detected Technology & Version | Status / Notes |
| :--- | :--- | :--- | :--- |
| **Frontend Runtime** | Language & Engine | TypeScript 5.9, React 19.2.7 | Modern React 19 ecosystem |
| **Frontend Bundler** | Build Tool | Vite 8.1.3 + @tailwindcss/vite 4.3.2 | Fast HMR, ESM native |
| **Frontend State** | Client State & Cache | Zustand 5.0.14, TanStack Query 5.101.2 | Dual store architecture |
| **Frontend 3D Visualizer**| WebGL Engine | Three.js 0.185.1, @react-three/fiber 9.6, @react-three/drei 10.7 | 3D factory layout rendering |
| **Frontend UI System** | Design System | Radix UI primitives, Tailwind CSS 4, Lucide icons, Framer Motion | Fully custom responsive components |
| **Backend Runtime** | Language & Platform | Node.js v24.17.0, TypeScript 5.9.2, tsx 4.20.5 | Modern Node CJS/TS execution |
| **Backend Framework** | Web Application | Express.js 5.2.1 | Express 5 core router |
| **Database ORM** | Object-Relational Mapper| Prisma ORM 7.9.1 with `@prisma/adapter-pg` 7.8 | Driver adapter architecture |
| **Database Engine** | Relational Database | PostgreSQL (hosted on AWS via Neon Serverless) | Connection string with SSL configuration |
| **Real-Time Telemetry** | WebSocket Engine | Socket.IO 4.8.3 | Bi-directional event bus (`TERMINAL_SCAN`, `MACHINE_STATUS`, `ALERT`) |
| **Document Generators** | PDF & Spreadsheet | PDFKit 0.19.1, pdfkit-table 0.2.11, ExcelJS 4.4.0 | Reporting export engine |
| **Security Packages** | Headers & Validation | Helmet 8.2.0, express-rate-limit 8.5.2, Zod 4.4.3 | Partial middleware implementation |

---

## 3. Module Inventory & Feature Mapping

### 3.1 Backend Modules (`Backend/src/modules/`) - 23 Modules
1. **`assignment`**: Daily shift allocation matrix (operator ↔ machine ↔ terminal).
2. **`attendance`**: NFC tap-in / tap-out clocking and worker presence records.
3. **`auth`**: Authentication controller and service (*Defect: orphaned, not mounted in root routes*).
4. **`bundle`**: Production bundle generation, piece counts, and status tracking.
5. **`dashboard`**: Executive KPIs, output rates, and active machine aggregations.
6. **`department`**: Factory organizational units (Sewing, Cutting, Finishing, QC).
7. **`floor`**: Multi-story factory floor hierarchy.
8. **`iot`**: Hardware terminal event handling, pulse inputs, and demo simulation.
9. **`live-factory`**: Machine status transitions, downtime reasons, and 2D floor grid.
10. **`machine`**: Machine registry, hardware status, and department assignments.
11. **`machine-type`**: Machine categories (Juki Single Needle, Brother Overlock, etc.).
12. **`operation`**: Standard manufacturing operations, Standard Allowed Minutes (SAM).
13. **`planning`**: Production order scheduling, timeline routing, and wizard allocation.
14. **`production-order`**: Production work orders, style codes, and target piece completion.
15. **`qc-check`**: Quality inspection checkpoints, defect logging, rework queues.
16. **`reports`**: Historical aggregations, export engines for Excel and PDF.
17. **`room`**: Spatial boundaries and lines within each floor.
18. **`shift`**: Shift schedules (Morning, Evening, Night) and break periods.
19. **`stage-log`**: Immutable audit logs of bundle scan-in / scan-out progression.
20. **`tag`**: RFID/NFC physical tag pool management and bundle binding.
21. **`terminal`**: Edge hardware terminals, IP addresses, and operational statuses.
22. **`websocket`**: Socket.IO centralized broadcaster and room manager.
23. **`worker`**: Operator profiles, RFID badges, and skill grade taxonomy.

### 3.2 Frontend Feature Modules (`frontend/src/features/`) - 21 Modules
1. `assignment` (Daily Operator Allocation UI)
2. `attendance` (Real-Time Attendance Tap & Roster UI)
3. `bundle` (Bundle Generation & Progress Table)
4. `dashboard` (Executive Dashboard with Live Metrics)
5. `department` (Department CRUD & Line Hierarchy)
6. `factory` (Live Factory Floor Overview & Drill-down Views)
7. `factory-layout` (Interactive 3D / 2D Factory Floor Visualizer)
8. `iot` (Hardware Terminal Emulation & Event Viewer)
9. `iot-demo` (Modular Interactive Hardware Demo Station)
10. `machine` (Machine Registry & Terminal Pairing)
11. `operation` (Standard Operations & SAM Configurator)
12. `planning` (Production Order Allocation Wizard)
13. `production-order` (Production Orders Lifecycle Management)
14. `qc` (Quality Inspection Terminal & Defect Logger)
15. `reports` (Production Analytics, Attendance & QC Reporting)
16. `settings` (System Configuration & Authentication UI)
17. `shift` (Shift Rostering & Working Hours Config)
18. `tag-workflow` (RFID Tag Provisioning & Stage Pipeline)
19. `terminal` (Edge Terminal Station Manager)
20. `user-management` (User Profiles & Permissions Matrix)
21. `worker` (Operator Registry, Skill Grades & Clocking)

---

## 4. Relational Database Schema & Data Models

The PostgreSQL schema defines **23 entities** with strict relational foreign keys:

```mermaid
erDiagram
    Department ||--o{ Machine : "contains"
    Department ||--o{ Worker : "employs"
    MachineType ||--o{ Machine : "classifies"
    Terminal ||--|| Machine : "pairs_with"
    Floor ||--o{ Room : "contains"
    Room ||--o{ Machine : "houses"
    Shift ||--o{ Assignment : "schedules"
    Worker ||--o{ Assignment : "assigned_to"
    Machine ||--o{ Assignment : "operates"
    Operation ||--o{ Assignment : "executes"
    Assignment ||--o{ Attendance : "records"
    ProductionOrder ||--o{ Bundle : "batches"
    Bundle ||--o{ BundleStageLog : "tracks"
    Bundle ||--o{ QCCheckLog : "inspected_by"
    Bundle ||--o{ BundleTagAssignment : "tagged_with"
    Machine ||--o{ MachineStatusEvent : "logs_downtime"
```

### Critical Database Indexing Deficiency
- **Total Models**: 23
- **Primary Keys**: 23 (`@id`)
- **Explicit Unique Indexes**: 10 (`@unique`)
- **Explicit Non-Unique Composite / Foreign Key Indexes**: **0** (`@@index` count: 0)
- **High-Risk Bottlenecks**:
  - `attendances(workerId, tapTime)` -> Full table scan on daily attendance calculation.
  - `bundle_stage_logs(bundleId, terminalId, scanTime)` -> Full table scan on live stage tracking.
  - `qc_check_logs(bundleId, checkedAt)` -> Full table scan on quality inspection queries.
  - `machine_status_events(machineId, eventTimestamp)` -> Full table scan on machine timeline.

---

## 5. API Architecture & Routing Map

- **Root Router**: [`Backend/src/routes/index.ts`](file:///d:/dasa/projects/nfc_erp/Backend/src/routes/index.ts)
- **Base URL Prefix**: `/api/v1`
- **Total Endpoint Count**: **76 registered endpoints** across 20 active route files.
- **Protocol**: HTTP/1.1 REST + JSON payloads + WebSocket ws://

---

## 6. Authentication, Authorization & Security Architecture

### Key Vulnerabilities Identified in Architecture Discovery:
1. **Unmounted Authentication Route**:
   `auth.routes.ts` (`/api/v1/auth/login`, `/api/v1/auth/register`) exists on disk but is **completely omitted** from `Backend/src/routes/index.ts`.
2. **Missing Dependencies**:
   `bcryptjs` and `jsonwebtoken` are imported in `auth.service.ts` and `auth.middleware.ts`, but neither was listed in `Backend/package.json` dependencies.
3. **No Schema Backing for User Entity**:
   `auth.service.ts` calls `prisma.user.*`, but `schema.prisma` contains **no `User` model**.
4. **Completely Unauthenticated API Surface**:
   None of the 76 registered API endpoints apply `requireAuth` middleware. Any anonymous HTTP client can perform destructive `DELETE`, `PUT`, and `POST` calls against master factory data.
5. **Permissive CORS Configuration**:
   [`Backend/src/app.ts`](file:///d:/dasa/projects/nfc_erp/Backend/src/app.ts#L10) invokes `app.use(cors())` with default wildcards (`*`), enabling arbitrary origin cross-site requests.
6. **Synchronous File I/O in Auth Middleware**:
   [`Backend/src/middleware/auth.middleware.ts`](file:///d:/dasa/projects/nfc_erp/Backend/src/middleware/auth.middleware.ts#L10) calls `fs.appendFileSync('auth-debug.log', ...)` synchronously on every failed auth check, dumping raw JWT tokens and blocking Node's event loop.
7. **Client-Side Auth Bypass Fallback**:
   [`frontend/src/features/settings/LoginPage.tsx`](file:///d:/dasa/projects/nfc_erp/frontend/src/features/settings/LoginPage.tsx#L31) catches backend auth errors and synthesizes a client-side mock admin session (`mockUser`, `demo-mock-jwt-token`) rather than enforcing server validation.

---

## 7. Adaptive Testing Strategy Matrix

| Category | Status | Applicable Tools & Strategy |
| :--- | :--- | :--- |
| **Database Integrity & Indexing** | **APPLICABLE** | PostgreSQL transaction tests, foreign key integrity, missing index audit, query plan analysis. |
| **API Contract & Validation** | **APPLICABLE** | Jest + Supertest / Node HTTP suite covering all 76 endpoints, status code verification, Zod error mapping. |
| **Authentication & Authorization** | **APPLICABLE** | JWT token lifecycle, role-based access control (RBAC), bcrypt hashing, login rate-limiting. |
| **Security Audit (OWASP Top 10)** | **APPLICABLE** | Input validation, IDOR testing, CORS auditing, security headers, token leakage, unauthenticated endpoint protection. |
| **500 Concurrent User Load** | **APPLICABLE** | Progressive concurrency evaluation (10 -> 25 -> 50 -> 100 -> 250 -> 500) targeting high-throughput endpoints (`/api/v1/iot/scan`, `/api/v1/attendance/tap`, `/api/v1/dashboard/overview`). |
| **Frontend & Responsive UI** | **APPLICABLE** | Viewport audits (Desktop 1920x1080, Laptop 1366x768, Tablet 768x1024, Mobile 375x667), TypeScript build resolution, bundle analyzer. |
| **WebSocket Telemetry** | **APPLICABLE** | Socket.IO connection stability, event broadcast verification, reconnect behavior, memory cleanup. |
| **File Upload Testing** | **NOT APPLICABLE** | The current application generates files (PDF/Excel exports) but has no multipart user file upload endpoints. |
| **Multi-Tenant Isolation** | **NOT APPLICABLE** | Single-factory deployment model; multi-tenancy is not implemented in current schema. |

---

## 8. Identified Architectural Defects & Priority Backlog

| Defect ID | Severity | Category | Description |
| :--- | :--- | :--- | :--- |
| **BUG-ARCH-001** | **CRITICAL** | Architecture / Security | Complete absence of authentication & authorization on all 76 production API endpoints. |
| **BUG-ARCH-002** | **CRITICAL** | Database / Auth | Missing `User` model in `schema.prisma`; backend auth service and admin seeding fail. |
| **BUG-ARCH-003** | **HIGH** | Reliability / Build | Frontend TypeScript compilation errors prevent `npm run build` from succeeding. |
| **BUG-ARCH-004** | **HIGH** | Security / Config | Permissive wildcard `cors()` middleware allows unconstrained cross-origin requests. |
| **BUG-ARCH-005** | **HIGH** | API / Error Handling | Centralized error handler fails to map Zod validation errors to HTTP 400, returning generic HTTP 500. |
| **BUG-ARCH-006** | **HIGH** | Database / Performance | Missing database indexes on all foreign key references across 23 models, jeopardizing 500-user concurrency. |
| **BUG-ARCH-007** | **MEDIUM** | Security / Telemetry | `auth.middleware.ts` logs raw JWT tokens to plaintext file via blocking `fs.appendFileSync`. |
| **BUG-ARCH-008** | **MEDIUM** | Performance / Rate Limiting| Rate limiting only applied to `/iot` and `/qc-checks`; login and master data endpoints are unprotected against brute-force/DDoS. |

---

## 9. Next Stage Transition
- **Completed**: Stage 1 (Architecture Discovery)
- **Next Stage**: Stage 2 (Baseline Testing & Verification)


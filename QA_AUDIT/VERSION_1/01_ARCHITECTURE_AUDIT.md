# 01 - Architecture Audit & Discovery Report

**Audit Version**: V1.0  
**Application**: FactoryOS (NFC Smart Factory MES & ERP)  
**Standard**: Enterprise Software Engineering & Architecture Quality Review  
**Date**: 2026-11-12  
**Author**: Lead Architecture & Enterprise QA Engineering Department  
**Current Status**: STAGE 1 COMPLETE — AWAITING STAGE 2 APPROVAL  

---

## 1. Executive Architecture Summary

FactoryOS is an integrated, industrial-grade Smart Factory Manufacturing Execution System (MES) and Enterprise Resource Planning (ERP) platform designed for modern apparel and garment production facilities. The platform bridges hardware IoT edge terminals (RFID, NFC, Barcode readers) with real-time shop floor visualization (2D drill-down grid & 3D Three.js digital twin), bundle tracking, worker skill matrix allocation, quality control checkpoints, and executive KPI reporting.

```text
+-----------------------------------------------------------------------------------+
|                                  CLIENT TIER                                      |
|  - React 19.2.7 + TypeScript 5.9.3 + Vite 8.1.3 + Tailwind CSS 4                  |
|  - Zustand 5.0.14 (Drill-Down / UI Stores) + TanStack Query 5.101.2 (Server State)|
|  - Three.js 0.185.1 + @react-three/fiber (3D Layout) + Radix UI Primitives        |
|  - Framer Motion 12.38.0 + Lucide React Icons + Sonner Notifications              |
+-----------------------------------------------------------------------------------+
                       |                                    ^
        HTTP REST API  |                                    | WebSocket (Socket.IO)
      (Axios Client v1)|                                    | Real-Time Broadcasts
                       v                                    |
+-----------------------------------------------------------------------------------+
|                                 APPLICATION TIER                                  |
|  - Node.js v24.17.0 LTS + Express.js 5.2.1 Core                                   |
|  - Layered Modular Architecture: Routes -> Controllers -> Services -> Repositories|
|  - Validation: Zod 4.4.3 schemas on input payloads                                |
|  - Real-Time Bus: Socket.IO 4.8.3 Centralized Broadcaster (Room: 'factory')       |
|  - Document Generators: PDFKit 0.19.1, pdfkit-table 0.2.11, ExcelJS 4.4.0         |
|  - Security: Helmet 8.2.0, express-rate-limit 8.5.2, bcryptjs 3.0.3, jwt 9.0.3    |
+-----------------------------------------------------------------------------------+
                       |
           SQL Queries | Prisma Client 7.9.1 + @prisma/adapter-pg 7.8.0
          (Connection  | Connection Pooling with SSL ('sslmode=require')
            Pool)      v
+-----------------------------------------------------------------------------------+
|                                  DATABASE TIER                                    |
|  - PostgreSQL 16 (Hosted on AWS via Neon Serverless)                              |
|  - 24 Relational Entities with strict Foreign Keys & Referential Integrity        |
|  - Active Seed Data: 4 Departments, 4 Machine Types, 4 Rooms, 420 Machines,       |
|    10 Workers, 5 Production Orders, 20 Bundles, Admin User account                |
+-----------------------------------------------------------------------------------+
```

---

## 2. Detected Technology Stack Inventory

| Tier | Component | Detected Technology & Version | Verification & Notes |
| :--- | :--- | :--- | :--- |
| **Frontend Framework** | Language & UI Engine | TypeScript 5.9.3, React 19.2.7 | Verified in `frontend/package.json` |
| **Frontend Bundler** | Build System & Compiler | Vite 8.1.3, `@tailwindcss/vite` 4.3.2 | Fast HMR, ESM native bundling |
| **Frontend State** | Client & Server Cache | Zustand 5.0.14, TanStack Query 5.101.2 | Dual store architecture |
| **3D Visualization** | WebGL Rendering Engine | Three.js 0.185.1, `@react-three/fiber` 9.6, `@react-three/drei` 10.7 | 3D factory floor digital twin |
| **UI Component System** | Component Library | Radix UI primitives, Tailwind CSS 4, Framer Motion | Fully custom enterprise theme |
| **Backend Runtime** | Platform & Language | Node.js v24.17.0, TypeScript 5.9.2, tsx 4.20.5 | Native ESM/CJS dual support |
| **Backend Framework** | Web Server Engine | Express.js 5.2.1 | Express 5 core router |
| **Database ORM** | Schema & Query Builder | Prisma ORM 7.9.1 with `@prisma/adapter-pg` 7.8.0 | Driver adapter architecture |
| **Database Engine** | Relational Database | PostgreSQL 16 (Neon Serverless, AWS ap-southeast-1) | Connection pooled via `pg` 8.22.0 |
| **Real-Time Engine** | WebSocket Infrastructure | Socket.IO 4.8.3 (`socket.io` & `socket.io-client`) | Subscribed to room: `factory` |
| **Payload Validation** | Schema Validator | Zod 4.4.3 | Applied on controller ingress |
| **Export Engines** | PDF & Spreadsheet | PDFKit 0.19.1, `pdfkit-table` 0.2.11, ExcelJS 4.4.0 | Reports export engine |
| **Security Layer** | Auth & Protection | Helmet 8.2.0, `express-rate-limit` 8.5.2, `bcryptjs` 3.0.3, `jsonwebtoken` 9.0.3 | Partial middleware implementation |
| **Testing Harness** | Unit & Integration | Jest 30.4.2, Supertest 7.2.2 | 8/8 baseline unit tests passing |

---

## 3. Complete Project Directory Structure

```text
nfc_erp/
├── Backend/
│   ├── dist/                          # Compiled CommonJS JavaScript output
│   ├── prisma/
│   │   ├── schema.prisma              # Database schema (24 models, 5 enums)
│   │   ├── seed.ts                    # Master initial data seeder
│   │   ├── seed-machines.ts           # Grid layout & 420 machines seeder
│   │   └── create-admin.ts            # Default administrator credential seeder
│   ├── src/
│   │   ├── config/                    # Environment & Prisma client configuration
│   │   ├── middleware/                # Auth, Rate limiting, Error handling
│   │   ├── modules/                   # 23 Modular domain directories
│   │   │   ├── assignment/            # Operator <-> Machine <-> Shift assignments
│   │   │   ├── attendance/            # NFC tap-in / tap-out clocking
│   │   │   ├── auth/                  # JWT login, registration, password hashing
│   │   │   ├── bundle/                # Garment bundles & barcode/tag association
│   │   │   ├── dashboard/             # Executive metrics & real-time aggregations
│   │   │   ├── department/            # Factory departments (Sewing, Cutting, etc.)
│   │   │   ├── floor/                 # Multi-floor physical hierarchy
│   │   │   ├── iot/                   # Hardware scans & demo simulation
│   │   │   ├── live-factory/          # Real-time machine status & downtime ticker
│   │   │   ├── machine/               # Machine asset registry & specs
│   │   │   ├── machine-type/          # Machine categories & operational limits
│   │   │   ├── operation/             # Garment manufacturing operations & SAM
│   │   │   ├── planning/              # Production planning & resource scheduler
│   │   │   ├── production-order/      # Work orders, quantities, styles
│   │   │   ├── qc-check/              # Quality checkpoints, defect logging
│   │   │   ├── reports/               # Excel / PDF reporting exports
│   │   │   ├── room/                  # Spatial rooms and machine lines
│   │   │   ├── shift/                 # Working shifts & break schedules
│   │   │   ├── stage-log/             # Audit logs of bundle progression
│   │   │   ├── tag/                   # Physical RFID/NFC tag pool
│   │   │   ├── terminal/              # Edge IoT terminals, heartbeat & IP map
│   │   │   ├── websocket/             # Centralized Socket.IO publisher
│   │   │   └── worker/                # Operator master profiles & skills
│   │   ├── routes/
│   │   │   └── index.ts               # Root API router mounting /api/v1/*
│   │   ├── app.ts                     # Express application definition & middleware
│   │   └── server.ts                  # HTTP & WebSocket server listener
│   ├── package.json
│   └── tsconfig.json
├── frontend/
│   ├── src/
│   │   ├── features/                  # 21 Feature modules
│   │   │   ├── assignment/            # Operator scheduling UI
│   │   │   ├── attendance/            # Live NFC attendance feed & analytics
│   │   │   ├── bundle/                # Bundle tracker & IoT simulator modal
│   │   │   ├── dashboard/             # Executive KPI dashboard
│   │   │   ├── department/            # Department management UI
│   │   │   ├── factory/               # 2D Live factory drilldown & ticker
│   │   │   ├── factory-layout/        # 3D Three.js factory digital twin
│   │   │   ├── iot/                   # Fullscreen hardware terminal emulator
│   │   │   ├── iot-demo/              # Order-driven IoT simulation station
│   │   │   ├── machine/               # Machine management & diagnostics
│   │   │   ├── machine-type/          # Machine classification UI
│   │   │   ├── operation/             # Operations & SAM configurator
│   │   │   ├── planning/              # Unified Planning Center & Board
│   │   │   ├── production-order/      # Order creation & tracking UI
│   │   │   ├── qc/                    # QC inspector terminal & defect logger
│   │   │   ├── reports/               # Production, attendance & QC reporting
│   │   │   ├── settings/              # System settings & login page
│   │   │   ├── shift/                 # Shift rostering UI
│   │   │   ├── tag-workflow/          # RFID provisioning pipeline
│   │   │   ├── terminal/              # Terminal station manager
│   │   │   ├── user-management/       # User profiles & RBAC UI
│   │   │   └── worker/                # Worker skill matrix & profiles
│   │   ├── layouts/                   # DashboardLayout & AuthLayout
│   │   ├── routes/                    # AppRouter, ProtectedRoute, GuestRoute
│   │   ├── services/                  # Axios HTTP client, Socket.IO client
│   │   ├── shared/                    # Reusable UI primitives, Modals, Badges
│   │   └── App.tsx
│   ├── package.json
│   ├── vite.config.ts
│   └── tsconfig.json
└── QA_AUDIT/                          # Enterprise Audit Documentation
    └── VERSION_1/
```

---

## 4. Database Architecture & Data Models (24 Models)

The PostgreSQL database contains **24 interconnected relational models** and **5 native enums**:

### 4.1 Domain Enums
- `RecordStatus`: `ACTIVE`, `INACTIVE`, `MAINTENANCE`
- `AttendanceType`: `IN`, `OUT`
- `BundleStatus`: `PENDING`, `IN_PROGRESS`, `COMPLETED`, `REJECTED`
- `OrderStatus`: `PLANNED`, `IN_PROGRESS`, `COMPLETED`, `CANCELLED`
- `TagStatus`: `AVAILABLE`, `ASSIGNED`, `DAMAGED`, `LOST`

### 4.2 Entity-Relationship Overview

```mermaid
erDiagram
    Floor ||--o{ Room : contains
    Room ||--o{ Machine : houses
    Department ||--o{ Machine : categorizes
    Department ||--o{ Worker : employs
    MachineType ||--o{ Machine : defines_type
    Terminal ||--o| Machine : paired_with
    Shift ||--o{ Assignment : schedules
    Worker ||--o{ Assignment : operates_as
    Machine ||--o{ Assignment : utilizes
    Operation ||--o{ Assignment : performs
    Assignment ||--o{ Attendance : clock_in_out
    ProductionOrder ||--o{ Bundle : batches
    ProductionOrder ||--o{ ProductionTask : defines_steps
    Operation ||--o{ ProductionTask : maps_to
    Bundle ||--o{ BundleStageLog : tracks_time
    Bundle ||--o{ QCCheckLog : inspects
    Bundle ||--o| BundleTagAssignment : tagged_with
    TagPool ||--o| BundleTagAssignment : provisions
    Machine ||--o{ MachineStatusEvent : logs_downtime
    StatusReasonCode ||--o{ MachineStatusEvent : explains_cause
    Worker ||--o{ WorkerSkill : certified_in
    SkillGrade ||--o{ WorkerSkill : rates
    User ||--o{ ActivityLog : audits
```

---

## 5. API Architecture & Communication Ingress

- **Base Endpoint**: `http://localhost:5000/api/v1`
- **Total Registered Endpoints**: **78 HTTP endpoints** across 21 module routers
- **Communication Protocol**: HTTP/1.1 REST (JSON) + WebSockets (Socket.IO over ws://)

### Key Functional Endpoints:
1. **`/auth`**: `POST /login`, `POST /register`, `GET /me`
2. **`/iot`**: `POST /scan` (hardware NFC scans), `GET /demo/context`, `POST /demo/bundle/advance`
3. **`/attendance`**: `POST /tap` (NFC card attendance punch), `GET /today`, `GET /worker/:id`
4. **`/terminals`**: `POST /heartbeat` (IoT keep-alive signal), `GET /`, `POST /`, `PUT /:id`
5. **`/live-factory`**: `GET /snapshot` (floor machine grid), `GET /ticker`, `POST /machines/:id/status`
6. **`/planning`**: `GET /dashboard`, `GET /resources`, `GET /tasks`, `POST /publish`, `POST /scheduler/auto/:id`
7. **`/production-orders`**: `GET /`, `POST /`, `GET /:id`, `PATCH /:id`
8. **`/bundles`**: `GET /`, `POST /`, `POST /:id/split`, `POST /:id/transfer`
9. **`/qc-checks`**: `GET /`, `POST /`, `GET /summary`, `GET /bundle/:id`
10. **`/reports`**: `GET /production`, `GET /qc`, `GET /attendance`, `GET /export/excel`, `GET /export/pdf`

---

## 6. Authentication and Authorization Structure

- **Authentication Protocol**: JWT (JSON Web Tokens) with HS256 signature.
- **Password Protection**: `bcryptjs` with salt rounds = 10.
- **Middleware**: `requireAuth` extracts `Bearer <token>` from HTTP `Authorization` header.
- **Roles Defined**:
  - `ADMIN`: Full system administrative and master configuration rights.
  - `MANAGER`: Production planning, shift scheduling, order creation, reports.
  - `OPERATOR`: Machine terminal operation and status view.
  - `QC_INSPECTOR`: Quality inspection checkpoints and defect logging.
  - `MAINTENANCE`: Machine repair and maintenance status logging.

---

## 7. Potential Security Risks & Architectural Deficiencies

1. **Permissive Ingress Authorization (CRITICAL)**:
   While `auth.middleware.ts` is implemented, the majority of business endpoints in `routes/index.ts` (e.g. `/departments`, `/machines`, `/workers`, `/planning`) are mounted without applying `requireAuth`, allowing unauthenticated HTTP clients to perform mutations if network is unsegmented.
2. **Wildcard CORS Configuration (HIGH)**:
   [`Backend/src/app.ts`](file:///d:/dasa/projects/nfc_erp/Backend/src/app.ts) uses `app.use(cors())` with default wildcard `*`, which allows unauthorized third-party web origins to issue requests.
3. **Fallback Secret in Production (HIGH)**:
   `JWT_SECRET` defaults to `"nfc_super_secret_key_2026"` if `process.env.JWT_SECRET` is unset.
4. **Rate Limiting Scope (MEDIUM)**:
   Rate limiters are configured on `/iot` and `/qc-checks`, but `/auth/login` lacks a dedicated brute-force rate limiter.
5. **Client-Side Auth Bypass Fallback (MEDIUM)**:
   `LoginPage.tsx` retains a legacy fallback that synthesizes a mock admin token if the backend is unreachable.

---

## 8. Existing Technical Issues & Performance Bottlenecks

1. **Missing Composite Database Indexes**:
   - `attendances(workerId, tapTime)` -> Full table scans during shift and daily reporting.
   - `bundle_stage_logs(bundleId, inTime, outTime)` -> Slow query execution during live tracking.
   - `machine_status_events(machineId, changedAt)` -> Query degradation as downtime history grows.
2. **Form State Preservation & Draft Recovery**:
   Multi-step wizard forms (such as `AllocationWizardModal.tsx` and bundle creation forms) do not persist drafts to `localStorage`. A sudden network disconnection or page reload drops user input.
3. **Dual State Management Overhead**:
   `useFactoryData.ts` and `useLiveFactory.ts` maintain separate polling intervals (10s and 15s) alongside WebSocket listeners, generating redundant network traffic.

---

## 9. Recommended Enterprise Testing Tools

| Category | Recommended Tool | Justification |
| :--- | :--- | :--- |
| **Unit & Integration** | **Jest 30** + **Supertest** | Standard TypeScript/Node test runner already configured in `Backend`. |
| **End-to-End (E2E)** | **Playwright** | Multi-browser headless automation (Chromium, Firefox, WebKit) for UI & WebSocket flows. |
| **Load & Concurrency** | **k6** | High-performance Go-based load testing for progressive 10 $\rightarrow$ 500 virtual user evaluation. |
| **Static Security (SAST)** | **Semgrep** & **npm audit** | Automated scanning of code patterns and dependency CVEs. |
| **Dynamic Security (DAST)**| **OWASP ZAP** / Manual Pen-test | Automated vulnerability scanning against active API routes. |
| **Database Profiling** | **PostgreSQL EXPLAIN ANALYZE** | Direct query performance and index optimization profiling. |

---

## 10. Application-Specific Testing Matrix

| Testing Category | Status | Evaluation & Strategy |
| :--- | :--- | :--- |
| **Database Integrity & Foreign Keys** | **APPLICABLE** | Verify 24 tables, cascading delete rules, uniqueness constraints, and transaction rollbacks. |
| **API Contract & Validation** | **APPLICABLE** | Audit all 78 endpoints for status codes (200, 201, 400, 401, 403, 404, 500) and Zod schema adherence. |
| **Authentication & RBAC** | **APPLICABLE** | Verify password hashing, token expiration, role enforcement, and brute-force protection. |
| **Cybersecurity (OWASP Top 10)** | **APPLICABLE** | Injection testing, broken access control, CORS audit, sensitive data leakage, rate-limiting. |
| **Real-Time WebSockets** | **APPLICABLE** | Verify Socket.IO latency, reconnection resilience, room partitioning, and event delivery. |
| **500 Concurrent User Load** | **APPLICABLE** | Progressive staging (10 -> 25 -> 50 -> 100 -> 250 -> 500 VUs) measuring P95/P99 latency and DB pool. |
| **UI & Responsive Layout** | **APPLICABLE** | Cross-device testing (Desktop 1920x1080, Tablet 768x1024, Mobile 375x667), dark mode, WCAG contrast. |
| **Data Preservation & Recovery** | **APPLICABLE** | Verify form state retention on refresh/network drop across Planning Center, Bundles, and QC. |
| **File Upload Security** | **NOT APPLICABLE** | Application generates outbound PDF/Excel reports; user file upload endpoints are not implemented. |
| **Multi-Tenant Isolation** | **NOT APPLICABLE** | Single-enterprise factory deployment architecture; multi-tenancy is not present in schema. |
| **Payment Gateway & Financials** | **NOT APPLICABLE** | Manufacturing execution only; no third-party payment gateways exist in scope. |

---

## 11. Testing Environment Requirements

1. **Operating System**: Windows 11 Enterprise (Tested & active host environment).
2. **Node.js**: v24.17.0 LTS.
3. **Database**: PostgreSQL 16 on Neon Serverless (AWS `ap-southeast-1`) with SSL mode active (`sslmode=require`).
4. **Network Ports**:
   - `5000`: Backend Express + Socket.IO Server.
   - `5173`: Frontend Vite React Dev Server.
5. **Environment Configuration**:
   - `Backend/.env`: `DATABASE_URL`, `PORT=5000`, `JWT_SECRET`, `NODE_ENV`.
   - `frontend/.env`: `VITE_API_URL=http://localhost:5000/api/v1`, `VITE_WS_URL=http://localhost:5000`.

---

## 12. Proposed 10-Stage Execution Sequence

1. **Stage 1 (Current)**: Architecture Discovery & Technology Stack Inspection $\rightarrow$ **DELIVERED (`01_ARCHITECTURE_AUDIT.md`)**.
2. **Stage 2**: Baseline Application Testing (Startup, database connectivity, baseline endpoint health) $\rightarrow$ `02_BASELINE_TEST_REPORT.md`.
3. **Stage 3**: Cybersecurity & Vulnerability Audit (OWASP Top 10, Auth, Ingress Security) $\rightarrow$ `03_SECURITY_AUDIT.md`.
4. **Stage 4**: Functional & Database Integrity Testing (CRUD, constraints, workflows, form resilience) $\rightarrow$ `04_FUNCTIONAL_DB_AUDIT.md`.
5. **Stage 5**: Complete API Audit (Validation, error handling, status codes, query efficiency) $\rightarrow$ `05_API_AUDIT.md`.
6. **Stage 6**: Performance & 500-User Progressive Load Testing $\rightarrow$ `06_PERFORMANCE_LOAD_AUDIT.md`.
7. **Stage 7**: Frontend, UI & Responsive Testing (Desktop, tablet, mobile viewports, WCAG) $\rightarrow$ `07_UI_RESPONSIVE_AUDIT.md`.
8. **Stage 8**: Advanced Data Consistency & Disaster Recovery Testing $\rightarrow$ `08_ADVANCED_TESTING_AUDIT.md`.
9. **Stage 9**: Controlled Bug Classification & Fixing $\rightarrow$ `09_BUG_FIXING_REGISTER.md`.
10. **Stage 10**: Final Regression Testing & Quality Certification $\rightarrow$ `10_FINAL_QUALITY_REPORT.md`.

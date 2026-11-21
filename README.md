# 🏭 "TEXNEX" Smart Garments ERP
### Enterprise Real-Time Apparel MES, Dynamic Shift Production Monitoring & Inline QC Execution System
**Powered by DASA Tech Software Solutions**

---

[![React 19](https://img.shields.io/badge/Frontend-React%2019-blue.svg?style=flat-square&logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/Language-TypeScript%205.8-3178c6.svg?style=flat-square&logo=typescript)](https://www.typescriptlang.org/)
[![Node.js](https://img.shields.io/badge/Backend-Node.js%20Express-green.svg?style=flat-square&logo=node.js)](https://nodejs.org/)
[![PostgreSQL Neon](https://img.shields.io/badge/Database-PostgreSQL%20(Neon)-00e599.svg?style=flat-square&logo=postgresql)](https://neon.tech/)
[![Prisma ORM](https://img.shields.io/badge/ORM-Prisma%20v7-2d3748.svg?style=flat-square&logo=prisma)](https://www.prisma.io/)
[![Tailwind CSS](https://img.shields.io/badge/Styling-Tailwind%20CSS-38b2ac.svg?style=flat-square&logo=tailwind-css)](https://tailwindcss.com/)
[![Socket.IO](https://img.shields.io/badge/RealTime-Socket.IO%20WebSockets-010101.svg?style=flat-square&logo=socket.io)](https://socket.io/)

---

## 📌 Table of Contents

- [🌟 Executive Summary & Industrial Scope](#-executive-summary--industrial-scope)
- [📚 Enterprise Architectural Documentation](#-enterprise-architectural-documentation)
- [🗂️ Enterprise Standard Directory Tree](#-enterprise-standard-directory-tree)
- [🧠 Core Manufacturing Concepts & Industry Principles](#-core-manufacturing-concepts--industry-principles)
  - [1. Progressive Bundle System (PBS) & NFC Tagging](#1-progressive-bundle-system-pbs--nfc-tagging)
  - [2. Standard Minute Value (SMV) & Line Balancing](#2-standard-minute-value-smv--line-balancing)
  - [3. Factory-Wide Idle Governance Principle](#3-factory-wide-idle-governance-principle)
  - [4. Shift-Isolated Production Planning & Multi-Shift Execution](#4-shift-isolated-production-planning--multi-shift-execution)
  - [5. 2-Tap RFID Inline Quality Control (QC) & AQL Protocol](#5-2-tap-rfid-inline-quality-control-qc--aql-protocol)
- [🔄 End-to-End System Architecture](#-end-to-end-system-architecture)
  - [1. Order Planning to IoT Shop-Floor Execution Pipeline](#1-order-planning-to-iot-shop-floor-execution-pipeline)
  - [2. Shift-Wise Production Monitoring & Handover Protocol](#2-shift-wise-production-monitoring--handover-protocol)
  - [3. RFID / NFC 2-Tap Inspection & Defect Remediation Lifecycle](#3-rfid--nfc-2-tap-inspection--defect-remediation-lifecycle)
- [🧩 Application Module Catalog](#-application-module-catalog)
  - [Frontend Features (`frontend/src/features`)](#-frontend-features)
  - [Backend Domain Modules (`Backend/src/modules`)](#-backend-domain-modules)
- [🗄 Relational Database Schema & Domain Entity Models](#-relational-database-schema--domain-entity-models)
- [🌐 REST API Specification](#-rest-api-specification)
- [🖨 Production Print Sheets & Manufacturing Travel Documents](#-production-print-sheets--manufacturing-travel-documents)
- [⚡ Developer Setup & Quick Start](#-developer-setup--quick-start)
- [🛠 Troubleshooting & Maintenance FAQ](#-troubleshooting--maintenance-faq)

---

## 📚 Enterprise Architectural Documentation

The TEXNEX codebase is organized according to enterprise software engineering standards. Complete architectural specifications, dependency matrices, and migration audit logs are documented in the following root technical documents:

| Specification Document | Scope & Contents |
| :--- | :--- |
| **[`PROJECT_ARCHITECTURE.md`](./PROJECT_ARCHITECTURE.md)** | Multi-tier topology, layer breakdown, real-time WebSocket telemetry, security & RBAC, zero-ghost idle governance, and manufacturing workflows. |
| **[`FOLDER_STRUCTURE.md`](./FOLDER_STRUCTURE.md)** | Standardized directory tree for Backend (`modules/`, `shared/`, `scripts/`, `tests/`) and Frontend (`app/`, `features/*/pages/`, `components/`, `stores/`), naming conventions, and file placement rules. |
| **[`MODULE_DEPENDENCIES.md`](./MODULE_DEPENDENCIES.md)** | Detailed dependency matrices across all 25 Backend domain modules, 22 Frontend feature slices, database relations, and isolation barriers. |
| **[`CODING_STANDARDS.md`](./CODING_STANDARDS.md)** | Corporate TypeScript rules, React 19 component standards, Express domain architecture, error handling conventions, and design system tokens. |
| **[`REFACTORING_CHANGELOG.md`](./REFACTORING_CHANGELOG.md)** | Full audit trail of file relocations, barrel re-exports, test suite isolation, and zero-regression verification checkpoints. |

---

## 🗂️ Enterprise Standard Directory Tree

```text
TEXNEX/
├── Backend/                       # Express + Prisma Enterprise Application Core
│   ├── prisma/                    # Relational Schema, Migrations & Database Seeding
│   ├── scripts/                   # Standalone Database & Maintenance Scripts
│   ├── tests/                     # Automated Contract, Resilience & Security Tests
│   └── src/
│       ├── config/                # Environment Schema & Prisma Client Singleton
│       ├── constants/             # Error Codes & Manufacturing Constants
│       ├── middleware/            # Auth, Error Handling, Logger & Validation
│       ├── modules/               # 25 Autonomous Domain Modules with Barrels
│       │   └── <domain>/          # controller, service, repository, routes, dto, index.ts
│       ├── routes/                # Versioned Gateway Route Aggregator (/api/v1/*)
│       ├── shared/                # ApiResponse, ApiError & Shared Types
│       ├── app.ts                 # Express Middleware & Application Pipeline
│       └── server.ts              # HTTP & Socket.IO Real-Time Server
│
├── frontend/                      # React 19 + Vite 8 Corporate Frontend
│   ├── public/                    # Static Assets (Logos, Icons, Audio)
│   └── src/
│       ├── app/                   # Root App Layer (providers/, router/, layouts/)
│       ├── assets/                # Corporate Branding & Vector Marks
│       ├── components/            # ui/, common/, forms/, tables/, dialogs/
│       ├── features/              # 22 Domain Feature Slices with pages/ & index.ts
│       ├── hooks/                 # Reusable Global React Hooks
│       ├── lib/                   # Utility Wrappers (Tailwind cn())
│       ├── services/              # API Client (api/), WebSockets (websocket/), React Query
│       ├── stores/                # Centralized Zustand Reactive State Stores
│       ├── types/                 # Shared TypeScript Type Declarations
│       ├── App.tsx                # App Root with AppProviders & Loading Screen
│       └── main.tsx               # React DOM Entry Point
│
├── PROJECT_ARCHITECTURE.md        # System Architecture Specification
├── FOLDER_STRUCTURE.md            # Standardized Directory Layout Guide
├── MODULE_DEPENDENCIES.md         # Domain & Feature Dependency Matrices
├── CODING_STANDARDS.md            # Corporate Coding & Quality Guidelines
├── REFACTORING_CHANGELOG.md       # Architecture Refactoring Audit Trail
└── README.md                      # Primary Application Manual
```

---

## 🌟 Executive Summary & Industrial Scope

**"TEXNEX" Smart Garments ERP** (powered by **DASA Tech Software Solutions**) is an enterprise-grade Manufacturing Execution System (MES) and Apparel Resource Planning platform designed for industrial garment factories running 500+ sewing machines, hundreds of operators, multiple shifts, and high-frequency bundle workflows.

The system delivers unified visibility and deterministic control from executive oversight down to the individual sewing needle:
- **Zero-Ghost Production Guard**: Strict state governance guarantees that if there are no active running orders, the entire factory and application remain strictly idle.
- **Dynamic Shift-Wise Production Matrix**: Complete scheduling and monitoring isolation across Day, Evening, and cross-midnight Overnight shifts with single-click routing duplication.
- **Independent Quality Control (QC) Ecosystem**: Dedicated registry and scheduling for 50+ quality inspectors, completely decoupled from stitching operators, synchronized directly with planning orders and machine positions.
- **Two-Way IoT Hardware Bridge**: Edge hardware readers (RFID/NFC/Barcode) track operator clock-in, machine seating, piece advancement, defect logging, and bundle progression with real-time WebSocket telemetry.

---

## 🧠 Core Manufacturing Concepts & Industry Principles

### 1. Progressive Bundle System (PBS) & NFC Tagging
In garment manufacturing, cut pieces are bundled into groups of 10, 12, 24, or 50 pieces accompanied by a physical travel ticket. **TEXNEX** modernizes this workflow using rewritable physical **NFC/RFID cards**:
- Each bundle receives a unique identifier: `PO-<OrderNumber>-B<BundleIndex>` (e.g. `PO-1002-B001`).
- Operators scan their RFID badge to authenticate at a workstation terminal, followed by scanning the bundle card.
- As the bundle advances through the Operation Routing Sequence (e.g. *Collar Making &rarr; Shoulder Join &rarr; Sleeve Attachment &rarr; Hemming*), immutable stage logs record standard cycle times, actual duration, and pieces produced.

### 2. Standard Minute Value (SMV) & Line Balancing
Every apparel operation has an established **Standard Minute Value (SMV)**—the standard time required for an operator of standard performance to complete the task:
$$\text{Estimated Task Time (Minutes)} = \text{Target Quantity} \times \text{Operation SMV}$$
$$\text{Line Efficiency \%} = \frac{\sum (\text{Actual Units Produced} \times \text{SMV})}{\text{Total Operators Clocked} \times \text{Shift Working Minutes}} \times 100$$
**TEXNEX** uses real-time operator skill matrices (Grade A, B, C) and machine speeds to suggest optimal seating layouts and prevent bottlenecks.

### 3. Factory-Wide Idle Governance Principle
A fundamental law of the **TEXNEX** apparel ERP:
> **"If there is NO active running production order (`status: RUNNING` or `IN_PROGRESS`), the ENTIRE APP & FACTORY IS 100% IDLE."**

When all orders are in `DRAFT`, `PLANNED`, or `COMPLETED` state:
- **Active Machines**: Strictly **`0 / N`** machines active. Every seat slot in the 2D visual factory grid renders with dashed gray borders.
- **Active Workers**: **`0`** operators active. Workers are marked on standby until an order is published.
- **Bundles & Pieces**: **`0`** in-progress bundles and 0 active output.
- **Factory Operating Banner**: An amber status banner is rendered:  
  `Factory Status: IDLE — No Active Production Order. All machines, operators, seats, bundles, and QC monitors are on standby.`
- **Database Safeguard**: Backend repositories filter out all active assignments, tasks, and bundles when no order is active, preventing orphaned historical records from appearing as ghost production.

### 4. Shift-Isolated Production Planning & Multi-Shift Execution
High-volume garment factories operate across multiple shifts to maximize machine utilization. **TEXNEX** supports complete shift isolation:

```text
┌─────────────────────────────────────────────────────────────────────────────────┐
│                           PRODUCTION ORDER (PO-1002)                            │
├───────────────────────────────┬─────────────────────────────────────────────────┤
│    SHIFT A (Morning 07-15)    │           OVERNIGHT SHIFT (22-06)               │
├───────────────────────────────┼─────────────────────────────────────────────────┤
│ • 4 Operations Planned        │ • 2 High-Priority Operations Planned            │
│ • 14 Operators (Seats A1-A14) │ • 8 Operators (Night Line B1-B8)                │
│ • QC Inspector: Dinesh (QC-04)│ • QC Inspector: Priya (QC-12)                   │
│ • Shift Output: 1,200 Pcs     │ • Shift Output: 800 Pcs                         │
└───────────────────────────────┴─────────────────────────────────────────────────┘
```

- **Shift-Wise Local Drafts**: In the Planning Center, drafts are keyed by `${orderId}_s${shiftId}` so configurations never collide or overwrite each other.
- **Shift Quick Tabs**: Interactive shift pills show shift name, operational hours, and active operation count (e.g. `[Shift A (Morning) • 4 ops]`, `[Overnight Shift • 2 ops]`).
- **1-Click Shift Routing Duplication**: When planning a night or weekend shift, planners can click `"Copy Routing from Shift A"` to replicate the operational sequence without having to re-select operations manually, then assign shift-specific operators and machines.
- **Dynamic Navbar Clock**: The Top Navbar calculates current factory shift in real time based on wall-clock time and active shift definitions (including cross-midnight overnight schedules).

### 5. 2-Tap RFID Inline Quality Control (QC) & AQL Protocol
Quality Control operates under international **Acceptable Quality Limit (AQL 1.5 / 2.5)** sampling standards:
- **Independent QC Staff Roster**: 50+ quality inspectors managed separately from sewing operators, with unique Staff IDs, NFC badge numbers, designations, and factory unit assignments.
- **Location-Based Roster Synchronization**: QC inspectors are allocated directly to planned floors, rooms, lines, and seat positions (`A1, A2, A3...`) for that specific shift.
- **The 2-Tap RFID Workflow**:
  1. *First Tap*: QC Inspector taps their badge on the mobile/edge terminal. The system verifies their project allocation, assigned shift, and target positions.
  2. *Second Tap*: Inspector scans an active bundle NFC card. The system opens the live inspection form.
  3. Inspector inspects sampled garments and inputs: Checked, Passed, Defective, and Rework quantities.
  4. Defects are categorized by severity: **Minor** (loose threads, slight dirt), **Major** (stitch skip, tension variation), and **Critical** (hole, broken needle, shaded panel).
  5. If defective pieces exceed threshold, the bundle is routed to the line rework queue and alerts are broadcasted via WebSockets.

---

## 🔄 End-to-End System Architecture

### 1. Order Planning to IoT Shop-Floor Execution Pipeline

```text
[Production Order Created]
         │
         ▼
[Bundle Generation Engine] ──► Physical NFC/Barcode Tags Linked
         │
         ▼
[Production Planning Center]
         │
         ├─────────────────────────────────────────────┐
         ▼                                             ▼
[Step 1: Production Staff Allocation]        [Step 2: QC Staff Allocation]
• Select Active Shift (Tabs)                 • Filter by Planned Shift
• Define Operation Routing Sequence          • Auto-detects Planned Floor & Row
• Map Machine Seats (A1, A2, B1...)          • Allocates Inspectors to Positions (A1-A5)
• Assign Workers (Skill Matrix matching)     • Coverage Indicator (100% / Partial)
         │                                             │
         └──────────────────────┬──────────────────────┘
                                ▼
                   [Publish Plan to Floor / IoT]
                                │
                                ▼
                   [Live Floor & Edge Readers]
                   • Workers Clock IN via NFC
                   • Bundles Advance at Workstations
                   • Real-Time WebSocket Telemetry
```

### 2. Shift-Wise Production Monitoring & Handover Protocol

```text
[Centralized Shift Master] (Shifts SH-A, SH-B, Overnight SH-C)
         │
         ▼
[Flexible Shift Scheduler] (Scenarios A through F)
         │
         ▼
[Live Shift Dashboard & KPI Engine]
• Target vs. Actual Output
• Real-Time Efficiency % & SMV Tracking
• Active On-Duty Workers vs. Absenteeism
• Machine Downtime & Category Breakdown (Mechanical, Electrical, Waiting for Bundle)
         │
         ▼
[Shift Handover Protocol]
• 12 Detailed Production & Machine Sections
• Digital Sign-off by Outgoing Supervisor
• Formal Verification & Acceptance by Incoming Supervisor
         │
         ▼
[Multi-Format Shift Production Reports] (A4 Landscape, A4 Portrait, A3 Master, Thermal)
```

### 3. RFID / NFC 2-Tap Inspection & Defect Remediation Lifecycle

```text
[QC Inspector at Station] ──► [1st Tap: Inspector Badge (NFC-QC-1004)]
                                        │
                                        ▼
                           [Identity & Allocation Verified]
                           • Validates Project, Shift & Assigned Positions (A1, A2, A3)
                           • Loads Active Running Bundles for this Order
                                        │
                                        ▼
                           [2nd Tap: Bundle NFC Card]
                                        │
                                        ▼
                           [Live Random Inspection Screen]
                           • Check Qty, Passed Qty, Defective Qty, Rework Qty
                           • Defect Classification: Minor | Major | Critical
                           • Defect Garment Location & Root Cause
                                        │
                                        ▼
                           [Inspection Results Logged]
                                        │
                   ┌────────────────────┴────────────────────┐
                   ▼                                         ▼
           [Bundle Passed]                           [Defects Detected]
     Advances to Next Operation                     • Bundle Flagged for Rework
                                                    • Real-Time Line Alert Triggered
                                                    • QC Pareto Analytics Updated
```

---

## 🧩 Application Module Catalog

### 🎨 Frontend Features

Located in `frontend/src/features/`:

| Module | Route / Key Components | Industrial Functionality |
| :--- | :--- | :--- |
| **Branding & Design System** | `shared/components/Logo.tsx`, `LoadingScreen.tsx` | "TEXNEX" Smart Garments enterprise identity powered by DASA Tech; responsive SVG/PNG logo marks on high-contrast cards. |
| **Production Planning Center** | `planning/PlanningCenterPage.tsx` | Visual capacity planner with Shift Quick Tabs, drag-and-drop operation routing, 2D machine seating grid, and 1-click shift routing duplication. |
| **QC Staff Allocation** | `planning/components/QCStaffAllocationSection.tsx` | Shift-filtered QC roster, position coverage analytics, inspector swapping, location transfer, and complete audit history. |
| **Shift Management & Monitoring** | `shift/ShiftsPage.tsx` | Shift Master CRUD, live factory hierarchy drilldown, shift comparison analytics, machine downtime logging, and 12-section handovers. |
| **Live Factory & Floor View** | `factory/LiveFactoryPage.tsx` | Real-time 2D digital twin visualizer showing running seats, idle machines, worker presence, and amber zero-order idle banner. |
| **Quality Control (QC)** | `qc/QCPage.tsx` | 2-tap inspection terminal, defect Pareto charts, rework queues, and inspector performance matrices. |
| **QC Staff Management** | `qc-staff/QCStaffPage.tsx` | Independent registry for 50+ QC inspectors with unique Staff IDs, NFC badge mapping, designations, and factory unit assignments. |
| **Production Orders** | `production-order/ProductionOrderPage.tsx` | Order lifecycle management, buyer/style details, target piece quantities, delivery deadlines, and completion percentages. |
| **Bundle & RFID Workflow** | `bundle/`, `tag-workflow/` | Batch/bundle generation, physical NFC tag association, piece counts, and stage progression logs. |
| **Machine & Machine Types** | `machine/MachinesPage.tsx` | Machinery registry (Single Needle, Overlock, Flatlock, Buttonhole), spatial coordinates (Floor, Room, Row, Position), and maintenance schedules. |
| **Worker Management** | `worker/WorkersPage.tsx` | Operator roster, NFC card numbers, skill matrices, grade ratings (A/B/C), and primary department assignments. |
| **Attendance & Clocking** | `attendance/AttendancePage.tsx` | Daily RFID clock-in/out tracking, shift-wise presence validation, and attendance logs. |
| **Dashboard & Top Navbar** | `dashboard/DashboardPage.tsx`, `TopNavbar.tsx` | Executive KPI dashboard, live shift performance comparison, and dynamic real-time shift badge. |

---

### ⚙️ Backend Domain Modules

Located in `Backend/src/modules/`:

| Module | Route Endpoint | Purpose & Core Logic |
| :--- | :--- | :--- |
| **Planning Module** | `/api/v1/planning` | Multi-shift resource availability, auto-plan matching algorithm, production task creation, and IoT order publication. |
| **QC & Allocations** | `/api/v1/qc` | Project QC allocation CRUD, shift filtering, inspector swaps, location transfers, audit trail, and 2-tap inspection submissions. |
| **QC Staff Module** | `/api/v1/qc-staff` | Independent QC inspector CRUD, RFID card validation, and designation management. |
| **Shift & Monitoring** | `/api/v1/shifts` | Shift definitions, live monitoring KPIs, factory hierarchy aggregation, downtime logging, and handover sign-offs. |
| **Machine & Spatial** | `/api/v1/machines` | Machinery inventory, spatial coordinates, and zero-running-order idle state enforcement. |
| **Production Order** | `/api/v1/production-orders` | Order creation, planned dates, target pieces, style numbers, and order status transitions. |
| **Bundle & Stage Log** | `/api/v1/bundles` | Bundle lifecycle, piece count tracking, RFID tag lookups, and immutable stage completion logs. |
| **Worker & Attendance** | `/api/v1/workers`, `/api/v1/attendance` | Worker profiles, NFC badge processing, daily shift attendance, and presence validation. |
| **Dashboard Metrics** | `/api/v1/dashboard` | Aggregated executive KPIs, live floor states, machine utilization, and shift comparison outputs. |
| **IoT & Terminals** | `/api/v1/terminals`, `/api/v1/iot` | Edge reader simulation, pulse inputs, and hardware terminal heartbeat monitor. |
| **WebSocket Engine** | `ws://localhost:5000` | Socket.IO broadcaster streaming real-time events (`bundle.updated`, `machine.running`, `attendance.in`, `qc.completed`). |

---

## 🗄 Relational Database Schema & Domain Entity Models

Database: **PostgreSQL (Neon DB)** via **Prisma ORM**.

```mermaid
erDiagram
    ProductionOrder ||--o{ Bundle : "contains"
    ProductionOrder ||--o{ ProductionTask : "schedules"
    ProductionOrder ||--o{ QCStaffAllocation : "allocates"
    ProductionOrder ||--o{ ShiftSchedule : "scheduled_in"
    
    Shift ||--o{ ProductionTask : "assigns"
    Shift ||--o{ QCStaffAllocation : "schedules"
    Shift ||--o{ ShiftSchedule : "defines"
    Shift ||--o{ ShiftDowntime : "records"
    Shift ||--o{ ShiftHandover : "hands_over"
    
    QCStaff ||--o{ QCStaffAllocation : "assigned_to"
    QCStaff ||--o{ QCInspectionSession : "inspects"
    QCStaffAllocation ||--o{ QCInspectionSession : "governs"
    QCStaffAllocation ||--o{ QCStaffAllocationHistory : "audits"
    
    Bundle ||--o{ QCInspectionSession : "sampled_in"
    Bundle ||--o{ BundleStageLog : "advances_through"
    QCInspectionSession ||--o{ QCDefectRecord : "logs_defects"
    
    Floor ||--o{ Room : "contains"
    Room ||--o{ Machine : "houses"
    Machine ||--o{ Assignment : "allocated_to"
    Machine ||--o{ ProductionTask : "executes"
    Worker ||--o{ Assignment : "assigned"
    Worker ||--o{ Attendance : "clocks"
```

### Key Models:
- **`ProductionOrder`**: Order Number, Buyer, Style Number/Name, Planned Quantity, Completed Quantity, Status (`DRAFT`, `PLANNED`, `RUNNING`, `COMPLETED`), Priority.
- **`Shift`**: Shift Code, Name, Start/End Time, Break Times, Grace Period, Overtime Threshold, Supervisor, Active Status, `isOvernight`.
- **`ProductionTask`**: Unique Task ID, Order ID, Operation ID, Department ID, Machine ID, Worker ID, Shift ID, Target Quantity, Estimated Time, Sequence Order, Status (`PLANNED`, `ASSIGNED`, `RUNNING`, `COMPLETED`).
- **`QCStaff`**: Unique Staff ID (`QC-001`), NFC Card ID (`NFC-QC-1001`), First/Last Name, Contact, Designation, Factory, Unit, Shift, Status (`ACTIVE`, `INACTIVE`).
- **`QCStaffAllocation`**: Links `QCStaff` to `ProductionOrder`, `Shift`, `Floor`, `Room`, `MachineArea`, array of `positions` (`["A1", "A2", "A3"]`), and responsibilities (`["Inline QC", "Measurement"]`).
- **`QCStaffAllocationHistory`**: Complete audit log recording swap reasons, transfers, supervisor approvals, and timestamps.
- **`QCInspectionSession`**: Inspection ID, Inspector ID, Bundle ID, Allocation ID, Checked Quantity, Passed Quantity, Defective Quantity, Rework Quantity, Status (`PASSED`, `REWORK`, `REJECTED`).
- **`QCDefectRecord`**: Defect Category (Stitching, Fabric, Measurement, Trim), Severity (`MINOR`, `MAJOR`, `CRITICAL`), Garment Location, Description.
- **`Machine`**: Machine Code, Name, Machine Type, Room ID, Row Index, Position Index, Status (`ACTIVE`, `IDLE`, `MAINTENANCE`, `OFFLINE`).

---

## 🌐 REST API Specification

### 1. Production Planning (`/api/v1/planning`)
- `GET /api/v1/planning/dashboard`: Returns planning KPI cards, active orders, and resource loads.
- `GET /api/v1/planning/tasks?productionOrderId=:id&shiftId=:shiftId`: Retrieves tasks isolated for the selected order and shift.
- `GET /api/v1/planning/resources?shiftId=:shiftId`: Fetches available workers and machines for the given shift.
- `POST /api/v1/planning/plan`: Publishes the production plan, updates machine coordinates, creates production tasks, and triggers IoT floor dispatch.

### 2. Shift Management & Monitoring (`/api/v1/shifts`)
- `GET /api/v1/shifts`: Lists all configured active and inactive shifts.
- `POST /api/v1/shifts`: Creates a new shift definition (supports cross-midnight overnight schedules).
- `GET /api/v1/shifts/monitoring/dashboard`: Real-time shift output, target pieces, efficiency %, worker count, running machines, and defect rate.
- `GET /api/v1/shifts/monitoring/hierarchy`: Factory hierarchy drilldown (`Factory → Unit → Floor → Room → Line → Machine → Operator`).
- `POST /api/v1/shifts/monitoring/reallocate-staff`: Moves operators across shifts with real-time double-booking protection.
- `POST /api/v1/shifts/monitoring/downtime`: Logs machine stoppage with categorization and resolution tracking.
- `POST /api/v1/shifts/monitoring/handovers`: Submits 12-section shift handover report with digital supervisor verification.

### 3. Quality Control & Inspector Allocation (`/api/v1/qc`)
- `GET /api/v1/qc/allocations?productionOrderId=:id`: Lists QC allocations for a specific production order.
- `POST /api/v1/qc/allocations`: Allocates a QC inspector to an order's shift, floor, line, and machine positions.
- `POST /api/v1/qc/allocations/:id/swap`: Swaps an absent inspector with another while recording mandatory audit rationale.
- `POST /api/v1/qc/allocations/:id/transfer`: Transfers an inspector's location with audit logging.
- `DELETE /api/v1/qc/allocations/:id`: Removes allocation while preserving all historical inspection records.
- `POST /api/v1/qc/tap`: Processes 1st tap (Inspector badge) or 2nd tap (Bundle NFC tag).
- `POST /api/v1/qc/inspections/:sessionId/submit`: Submits final inspection session data with itemized defect records.

### 4. Independent QC Staff Management (`/api/v1/qc-staff`)
- `GET /api/v1/qc-staff`: Retrieves all QC inspectors (supports `?status=ACTIVE` and search filters).
- `POST /api/v1/qc-staff`: Registers a new QC staff member with unique Staff ID and NFC card binding.
- `PUT /api/v1/qc-staff/:id`: Updates inspector profile, contact details, or assigned factory unit.
- `DELETE /api/v1/qc-staff/:id`: Soft-deactivates or deletes an inspector profile.

---

## 🖨 Production Print Sheets & Manufacturing Travel Documents

**TEXNEX** features industrial print templates built for garment shop floors:

### 1. Production Plan & 14-Column QC Allocation Travel Sheet
- Accessible directly from the Planning Center via **"Print Plan"** (`ProductionPlanPrintModal`).
- Formats: **A4 Landscape**, **A4 Portrait**, **A3 Large Format**.
- **Branding**: Contains the official DASA Tech emblem, `"TEXNEX" SMART GARMENTS`, and factory identification.
- **Shift Filter**: Print toolbar allows toggling between printing the currently selected shift or all shifts.
- **Dedicated 14-Column QC Roster**:
  | # | Field | Description |
  | :--- | :--- | :--- |
  | 1 | **QC Staff Name** | Name of the assigned quality inspector |
  | 2 | **Staff ID** | Unique company QC Staff identifier (`QC-004`) |
  | 3 | **RFID / NFC ID** | Registered hardware card ID (`NFC-QC-1004`) |
  | 4 | **Machine / Position** | Exact positions covered (e.g. `A1, A2, A3`) |
  | 5 | **Factory** | Main Facility |
  | 6 | **Unit** | Production Unit (e.g. Unit 1) |
  | 7 | **Hall** | Main Stitching Hall |
  | 8 | **Floor** | Assigned floor number |
  | 9 | **Line / Row Location**| Machine Line / Row (e.g. Row A) |
  | 10 | **Assigned Shift** | Shift Name & Code (e.g. `Morning Shift A`) |
  | 11 | **Shift Start Time** | Shift start timing (e.g. `07:00`) |
  | 12 | **Shift End Time** | Shift end timing (e.g. `15:00`) |
  | 13 | **Production Plan** | Associated Production Order Number |
  | 14 | **Allocation Date** | Official allocation date |
- **Sign-off Certification**: Formal approval blocks for Planning Officer, Floor Supervisor, QC Head, and Factory General Manager.

### 2. Bundle Physical NFC Sticker Tag
- Accessible from **"Assign NFC Tags"** (`BundleTagsModal`).
- Generates peel-and-stick labels displaying the DASA emblem, `"TEXNEX" SMART GARMENTS`, Bundle ID barcode, piece quantity, and NFC tag ID for physical bundle attachment.

---

## ⚡ Developer Setup & Quick Start

### Prerequisites
- **Node.js**: `v18.0.0` or higher
- **Package Manager**: `npm` (v9+) or `pnpm`
- **Database**: PostgreSQL (Local instance or Neon Serverless PostgreSQL)

### 1. Repository Clone & Environment Configuration

```bash
git clone https://github.com/JEYAWIN-D/nfc_erp.git
cd nfc_erp
```

#### Backend Environment: `Backend/.env`
```env
PORT=5000
DATABASE_URL="postgresql://<username>:<password>@<neon-db-hostname>/neondb?sslmode=require"
JWT_SECRET="your_secure_jwt_secret_key"
NODE_ENV="development"
```

#### Frontend Environment: `frontend/.env`
```env
VITE_API_URL="http://localhost:5000"
VITE_WS_URL="http://localhost:5000"
```

---

### 2. Backend Initialization & Database Migration

```bash
cd Backend
npm install
npx prisma generate
npx prisma migrate dev
npm run build
```

---

### 3. Frontend Initialization

```bash
cd ../frontend
npm install
npx tsc -b
```

---

### 4. Running the Development Services

#### Terminal 1 — Start Backend Server:
```bash
cd Backend
npm run start
# Server starts on port 5000: http://localhost:5000
# WebSocket server initialized: ws://localhost:5000
# Health check: http://localhost:5000/health -> {"status":"healthy"}
```

#### Terminal 2 — Start Frontend Application:
```bash
cd frontend
npm run dev
# Vite dev server starts on http://localhost:5173
```

Demo Credentials:
- **Email**: `admin@factory.com`
- **Password**: `password`

---

## 🛠 Troubleshooting & Maintenance FAQ

| Issue / Error | Root Cause | Verified Solution |
| :--- | :--- | :--- |
| **`ERR_CONNECTION_REFUSED` on port 5000** | Backend daemon process was stopped or server host restarted. | Run `cd Backend; npm run start`. Verify with `curl http://localhost:5000/health`. |
| **WebSocket Connection Failed (`ws://localhost:5000`)** | WebSocket upgrade blocked or client set to websocket transport only. | Client is configured with `transports: ["polling", "websocket"]`. Ensure port 5000 is open. |
| **Machines appearing allocated when no order is active** | Legacy database assignments created during manual seeding. | Resolved via zero-order governance: backend queries check `status IN ('RUNNING', 'IN_PROGRESS')`. If 0 orders, machines strictly report idle. |
| **Planning allocations showing the same across all shifts** | Drafts were keyed only by order ID. | Resolved: drafts are keyed by `${orderId}_s${shiftId}`, with interactive Shift Quick Tabs and one-click routing copy. |
| **Logo image appearing dark or invisible** | Raw PNG data was read without unfiltering scanline algorithms. | Resolved: assets regenerated with full PNG scanline reconstruction (`dasa-mark.png` & `dasa-logo-tight.png`) on white contrast cards. |
| **Vite 500 on modal reload** | Missing explicit `import React` in JSX components. | Resolved: all modal components explicitly import `React`. Verified with `npx tsc -b` (0 errors). |

---

<div align="center">
  <img src="frontend/public/dasa-mark.png" width="48" height="48" alt="DASA Tech" />
  <p><strong>"TEXNEX" Smart Garments ERP Platform</strong></p>
  <p>© 2026 Powered by DASA Tech Software Solutions. All rights reserved.</p>
</div>

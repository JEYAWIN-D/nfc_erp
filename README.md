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
[![Timezone](https://img.shields.io/badge/Timezone-Asia%2FKolkata%20(IST)-orange.svg?style=flat-square)](https://en.wikipedia.org/wiki/Indian_Standard_Time)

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
  - [6. Real-Time IoT Ingress & Terminal Active Bundle Auto-Detection](#6-real-time-iot-ingress--terminal-active-bundle-auto-detection)
  - [7. Shift-Wise Order Traceability & Staff Drill-Downs (Sections 3A - 3D)](#7-shift-wise-order-traceability--staff-drill-downs-sections-3a---3d)
  - [8. Piece-Wise QC Balance Formula & Defect Requirement System](#8-piece-wise-qc-balance-formula--defect-requirement-system)
  - [9. Factory Attendance Calendar & Full-Career Timeline](#9-factory-attendance-calendar--full-career-timeline)
  - [10. Authoritative Timezone Governance (IST / Asia/Kolkata)](#10-authoritative-timezone-governance-ist--asiakolkata)
- [🔄 End-to-End System Architecture](#-end-to-end-system-architecture)
  - [1. Order Planning to IoT Shop-Floor Execution Pipeline](#1-order-planning-to-iot-shop-floor-execution-pipeline)
  - [2. Shift-Wise Production Monitoring & Handover Protocol](#2-shift-wise-production-monitoring--handover-protocol)
  - [3. Terminal Tap & Inline QC Inspection Flow](#3-terminal-tap--inline-qc-inspection-flow)
- [🧩 Application Module Catalog](#-application-module-catalog)
  - [Frontend Features (`frontend/src/features`)](#-frontend-features)
  - [Backend Domain Modules (`Backend/src/modules`)](#-backend-domain-modules)
- [🗄 Relational Database Schema & Domain Entity Models](#-relational-database-schema--domain-entity-models)
- [🌐 REST API Specification](#-rest-api-specification)
- [🖨 Production Print Sheets & Manufacturing Travel Documents](#-production-print-sheets--manufacturing-travel-documents)
- [⚡ Developer Setup & Quick Start](#-developer-setup--quick-start)
- [🌿 Git Branch & Collaboration Workflow](#-git-branch--collaboration-workflow)
- [🛠 Troubleshooting & Maintenance FAQ](#-troubleshooting--maintenance-faq)

---

## 📚 Enterprise Architectural Documentation

The TEXNEX codebase is organized according to enterprise software engineering standards. Complete architectural specifications, dependency matrices, and migration audit logs are documented in the following root technical documents:

| Specification Document | Scope & Contents |
| :--- | :--- |
| **[`PROJECT_ARCHITECTURE.md`](./PROJECT_ARCHITECTURE.md)** | Multi-tier topology, layer breakdown, real-time WebSocket telemetry, security & RBAC, zero-ghost idle governance, and manufacturing workflows. |
| **[`FOLDER_STRUCTURE.md`](./FOLDER_STRUCTURE.md)** | Standardized directory tree for Backend (`modules/`, `shared/`, `scripts/`, `tests/`) and Frontend (`app/`, `features/*/pages/`, `components/`, `stores/`), naming conventions, and file placement rules. |
| **[`MODULE_DEPENDENCIES.md`](./MODULE_DEPENDENCIES.md)** | Detailed dependency matrices across all 25 Backend domain modules, 23 Frontend feature slices, database relations, and isolation barriers. |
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
│       │   ├── iot/               # IoT Tap Processor & Hardware Reader Telemetry
│       │   ├── production-order/  # Order Lifecycle & Shift Traceability Service
│       │   ├── qc/                # QC Inspection Sessions, Defects & Rework
│       │   ├── qc-staff/          # Independent Quality Inspector Roster
│       │   ├── shift/             # Shift Masters, Handovers & Downtimes
│       │   └── ...                # Other domain modules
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
│       ├── features/              # 23 Domain Feature Slices with pages/ & index.ts
│       │   ├── attendance/        # Attendance Calendar & Career History
│       │   ├── factory/           # 2D Digital Twin Visualizer
│       │   ├── iot-demo/          # Step-Wise Floor Execution & NFC Terminal Console
│       │   ├── planning/          # Visual Planning Center, Bundle Segregation & QC Allocations
│       │   ├── production-order/  # Traceability Matrix & Inline QC Dialog
│       │   ├── qc/                # QC Terminal & Defect Management
│       │   └── ...                # Other feature slices
│       ├── hooks/                 # Reusable Global React Hooks
│       ├── lib/                   # Utility Wrappers (Tailwind cn())
│       ├── services/              # API Client (api/), WebSockets (websocket/), React Query
│       ├── shared/utils/          # Centralized Date & IST Formatting Utilities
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
- **Full Traceability & Accountability**: Shift-wise traceability matrices connecting orders, shifts, machines, operators, and QC inspectors with piece-level accounting.

---

## 🧠 Core Manufacturing Concepts & Industry Principles

### 1. Progressive Bundle System (PBS) & NFC Tagging
In garment manufacturing, cut pieces are bundled into groups of 10, 12, 24, or 50 pieces accompanied by a physical travel ticket. **TEXNEX** modernizes this workflow using rewritable physical **NFC/RFID cards**:
- Each bundle receives a unique identifier: `PO-<OrderNumber>-B<BundleIndex>` (e.g. `PO-1002-B001`).
- Operators scan their RFID badge to authenticate at a workstation terminal, followed by scanning the bundle card.
- As the bundle advances through the Operation Routing Sequence (e.g. *Collar Making → Shoulder Join → Sleeve Attachment → Hemming*), immutable stage logs record standard cycle times, actual duration, and pieces produced.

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

### 6. Real-Time IoT Ingress & Terminal Active Bundle Auto-Detection
On the shop floor, sewing operators open bundles at their workstation terminals. When a QC Inspector arrives at an active machine:
1. **Single QC Card Tap**: The inspector taps their NFC badge (e.g. `62E9695C`) on the workstation terminal (e.g. `A2`).
2. **Instant Active Bundle Detection**: The backend ([`nxm-tap-processor.service.ts`](Backend/src/modules/iot/service/nxm-tap-processor.service.ts)) instantly queries for the **actively open bundle** on that machine/terminal (`bundleStageLog.outTime === null`).
3. **Automatic Context Binding**: The system pulls the target bundle, style, order number, total piece count, open time in IST, operator name, and operation.
4. **WebSocket Broadcast**: Emits `qc.bundle_opened_inspection` with the complete bundle context, opening the live inspection form on terminal and control room displays without manual bundle code entry.

### 7. Shift-Wise Order Traceability & Staff Drill-Downs (Sections 3A - 3D)
In the Order Traceability Center ([`OrderTraceabilityPage.tsx`](frontend/src/features/production-order/traceability/OrderTraceabilityPage.tsx)):
- **Section 3A**: Shift-Wise Manufacturing Matrix (Date, Shift, Staff Count, Bundles Handled, Pieces Produced, QC Inspection Rate, Downtime).
- **Section 3B**: Staff Participating in Shift (Production Operators and QC Inspectors).
- **Section 3C**: **Bundles Handled by Operator** (Expanded view showing Bundle #, Operation, Opened Time, Closed Time, Duration, Quantity, and QC Status).
- **Section 3D**: **Bundles Inspected by QC Inspector** (Expanded view showing Bundle #, Style, Operation, Opened (IST), Closed (IST), Total Pcs, Verified Pass, Damage, Rework, New Prepare, Requirements / Remarks, Status, and a direct `Record / Edit QC` action button).

### 8. Piece-Wise QC Balance Formula & Defect Requirement System
Inline inspection dialogs enforce mathematical piece balance across the entire bundle quantity:
$$\text{Total Bundle Quantity} = \text{Verified (Pass)} + \text{Damage (Defective)} + \text{Rework} + \text{New Prepare (Replacement)} + \text{Pending}$$

- **1. Verified Pass (`verifiedQty`)**: Pieces meeting standard quality criteria.
- **2. Damage (`defectiveQty`)**: Irreparable garment defects.
- **3. Rework (`reworkQty`)**: Garments routed back to the sewing operator for correction.
- **4. New Prepare (`newPrepareQty` / `rejectedQty`)**: Pieces requiring re-cutting or new preparation.
- **5. Pending (`pendingQty`)**: Remaining uninspected pieces.
- **Quick Requirement Tags**: One-click chips to append industrial rework requirements:
  `[Seam Realignment]`, `[Hem Re-stitching]`, `[Needle Tension Adjust]`, `[Thread Trimming]`, `[Label Alignment]`, `[Stain Removal]`, `[Re-cut Sleeve]`, `[Ironing / Pressing]`.

### 9. Factory Attendance Calendar & Full-Career Timeline
Operator profile drawers provide complete historical attendance tracking ([`AttendanceCalendar.tsx`](frontend/src/features/attendance/components/drawer-tabs/AttendanceCalendar.tsx)):
- Automatically defaults to the current active manufacturing date (**November 2026**).
- Features **`[Job Start]`** and **`[Today]`** quick-jump buttons to toggle between the operator's first joining date and the current date.
- Full Month & Year dropdowns allow inspecting historical shift attendance, late arrivals, approved leaves, weekend off-days, and working hours across any past month.

### 10. Authoritative Timezone Governance (IST / Asia/Kolkata)
Manufacturing operations and edge RFID hardware clocks are strictly unified under **Indian Standard Time (IST / Asia/Kolkata / UTC+05:30)**:
- All raw timestamps (UTC ISO format `...Z` or Postgres timestamps) are parsed and converted to IST via central utility functions ([`date.utils.ts`](frontend/src/shared/utils/date.utils.ts)):
  - `formatTimeToIST(date, options)`: Formats time as `hh:mm A` or `hh:mm:ss A` in IST.
  - `formatDateTimeToIST(date, options)`: Formats full date-time as `DD MMM YYYY, hh:mm A` in IST.
- Shift grouping logic computes bucket keys in local IST time, ensuring evening and night shifts are assigned to the correct operational date.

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
                   • Workers Clock IN via NFC or Floor Console
                   • Step-Wise Bundle Execution (Step 1 → Step 2 → Step N → Final QC)
                   • Completed bundles move immediately to Completed History & release to next step
                   • Operators & machines ordered strictly by Operation Routing Sequence
                   • Bidirectional Socket.IO + 3s/5s Auto-Sync (Frontend ↔ Backend ↔ IoT)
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

### 3. Terminal Tap & Inline QC Inspection Flow

```text
[Operator Opens Bundle on Terminal A2]
                   │
                   ▼
     [bundleStageLog.outTime === null]
                   │
[QC Inspector Taps Badge (62E9695C) on Terminal A2]
                   │
                   ▼
[Backend Resolves Open Bundle & Context]
• Bundle #, Style, Order #, Quantity (50 pcs)
• Open & Close Times in IST, Operator Name
                   │
                   ▼
[WebSocket Broadcasts qc.bundle_opened_inspection]
                   │
                   ▼
[Inline QC Inspection Dialog / Terminal Page Opens]
• 1. Verified Pass (Manually Checked)
• 2. Damage / Defective
• 3. Rework Required
• 4. New Prepare / Replacement
• 5. Pending Balance
• Requirement Chips: [+ Seam Realignment], [+ Hem Re-stitching]
                   │
                   ▼
        [Inspection Submitted]
• Piece-level balance validated (Sum === Bundle Qty)
• Real-time updates pushed to Order Traceability & Shift Matrix
```

---

## 🧩 Application Module Catalog

### 🎨 Frontend Features

Located in `frontend/src/features/`:

| Module | Route / Key Components | Industrial Functionality |
| :--- | :--- | :--- |
| **Order Traceability** | `production-order/traceability/OrderTraceabilityPage.tsx` | Shift-wise manufacturing matrix, Section 3C (Worker bundles), Section 3D (QC Inspector bundles), and multi-report generator. |
| **Inline QC Dialog** | `production-order/traceability/InlineQCInspectionDialog.tsx` | 5-way piece tally validation, bundle metadata display, and quick requirement tag chips. |
| **QC Terminal** | `qc/QCTerminalPage.tsx` | Instant terminal-based bundle scanning, accountability trail in IST, piece categorization, and 1-click verdicts. |
| **Attendance Calendar** | `attendance/components/drawer-tabs/AttendanceCalendar.tsx` | Full-career attendance visualizer with `[Job Start]` and `[Today]` navigation, late tracking, and work hours. |
| **IoT Floor Execution** | `iot-demo/IotDemoPage.tsx` | Project-wise step-by-step bundle pipeline (`Step 1 → Step 2 → Step N → Final QC`), routing-ordered operators, active staff tracking, and completed bundle history. |
| **IoT Monitoring** | `iot/IotMonitoringPage.tsx` | Real-time edge terminal telemetry, hardware command queue, NFC tap simulator, and live WebSocket/3s auto-sync. |
| **Production Planning** | `planning/PlanningCenterPage.tsx` | Visual capacity planner with Shift Quick Tabs, Operation Routing Sequence, dynamic Bundle Segregation, 2D seating grid, and 1-click routing duplication. |
| **QC Staff Allocation** | `planning/components/QCStaffAllocationSection.tsx` | Shift-filtered QC roster, position coverage analytics, inspector swapping, and audit history. |
| **Shift Management** | `shift/ShiftsPage.tsx` | Shift Master CRUD, live factory hierarchy drilldown, shift comparison analytics, downtime logging, and 12-section handovers. |
| **Live Factory & Floor**| `factory/LiveFactoryPage.tsx` | Real-time 2D digital twin visualizer showing running seats, idle machines, worker presence, and zero-order idle banner. |
| **QC Staff Registry** | `qc-staff/QCStaffPage.tsx` | Independent registry for 50+ QC inspectors with Staff IDs, NFC badge mapping, and unit assignments. |
| **Production Orders** | `production-order/ProductionOrderPage.tsx` | Order lifecycle management, buyer/style details, target piece quantities, and delivery deadlines. |
| **Bundle & RFID Workflow**| `bundle/`, `tag-workflow/` | Batch/bundle generation, physical NFC tag association, piece counts, and stage progression logs. |
| **Machine Registry** | `machine/MachinesPage.tsx` | Machinery inventory (Single Needle, Overlock, Flatlock), spatial coordinates, and maintenance logs. |
| **Worker Roster** | `worker/WorkersPage.tsx` | Operator roster, NFC card numbers, skill matrices, and grade ratings (A/B/C). |
| **Dashboard & Navbar** | `dashboard/DashboardPage.tsx`, `TopNavbar.tsx` | Executive KPI dashboard, live shift performance comparison, and dynamic real-time shift badge. |

---

### ⚙️ Backend Domain Modules

Located in `Backend/src/modules/`:

| Module | Route Endpoint | Purpose & Core Logic |
| :--- | :--- | :--- |
| **IoT & Tap Processor** | `/api/v1/iot` | Processes live hardware events (`kind: 'qc_staff'`, `'worker'`, `'bundle'`), terminal open bundle detection, and WebSocket broadcasting. |
| **Order Traceability** | `/api/v1/production-orders` | Historical shift-wise aggregation (Sections 3A-3D), QC bundle linking, defect rollups, and IST date normalization. |
| **Planning Module** | `/api/v1/planning` | Multi-shift resource availability, auto-plan matching algorithm, production task creation, and IoT order publication. |
| **QC & Allocations** | `/api/v1/qc` | Project QC allocation CRUD, shift filtering, inspector swaps, location transfers, audit trail, and 2-tap inspection submissions. |
| **QC Staff Module** | `/api/v1/qc-staff` | Independent QC inspector CRUD, RFID card validation, and designation management. |
| **Shift & Monitoring** | `/api/v1/shifts` | Shift definitions, live monitoring KPIs, factory hierarchy aggregation, downtime logging, and handover sign-offs. |
| **Machine & Spatial** | `/api/v1/machines` | Machinery inventory, spatial coordinates, and zero-running-order idle state enforcement. |
| **Bundle & Stage Log** | `/api/v1/bundles` | Bundle lifecycle, piece count tracking, RFID tag lookups, and immutable stage completion logs. |
| **Worker & Attendance**| `/api/v1/workers`, `/api/v1/attendance` | Worker profiles, NFC badge processing, daily shift attendance, and presence validation. |
| **WebSocket Engine** | `ws://localhost:5000` | Socket.IO broadcaster streaming real-time events (`qc.bundle_opened_inspection`, `bundle.updated`, `machine.running`). |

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
- **`QCStaff`**: Unique Staff ID (`QC-62E9695C`), NFC Card ID (`62E9695C`), First/Last Name, Contact, Designation, Factory, Unit, Shift, Status (`ACTIVE`, `INACTIVE`).
- **`QCStaffAllocation`**: Links `QCStaff` to `ProductionOrder`, `Shift`, `Floor`, `Room`, `MachineArea`, array of `positions` (`["A1", "A2", "A3"]`), and responsibilities (`["Inline QC", "Measurement"]`).
- **`QCInspectionSession`**: Inspection ID, Inspector ID, Bundle ID, Allocation ID, Checked Quantity, Verified (Passed) Quantity, Defective Quantity, Rework Quantity, Rejected (New Prepare) Quantity, Status (`PASSED`, `REWORK_REQUIRED`, `REJECTED`, `IN_PROGRESS`).
- **`QCDefectRecord`**: Defect Category (Stitching, Fabric, Measurement, Trim), Severity (`MINOR`, `MAJOR`, `CRITICAL`), Garment Location, Description.
- **`Bundle`**: Bundle Number (`BDL-91C62D06`), Quantity (50 pcs), Current Machine ID, Current Worker ID, Current Operation ID, QC Status (`PENDING`, `IN_PROGRESS`, `PASSED`, `REWORK_REQUIRED`).
- **`BundleStageLog`**: In-Time, Out-Time, Duration, Terminal ID, Shift ID, Operator ID, Operation ID.

---

## 🌐 REST API Specification

### 1. Production Planning (`/api/v1/planning`)
- `GET /api/v1/planning/dashboard`: Returns planning KPI cards, active orders, and resource loads.
- `GET /api/v1/planning/tasks?productionOrderId=:id&shiftId=:shiftId`: Retrieves tasks isolated for the selected order and shift.
- `GET /api/v1/planning/resources?shiftId=:shiftId`: Fetches available workers and machines for the given shift.
- `POST /api/v1/planning/publish`: Publishes or updates the production plan, regenerates uncompleted bundles when bundle segregation changes, updates machine coordinates, creates production tasks, and triggers IoT floor dispatch.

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
- `POST /api/v1/qc/tap`: Processes 1st tap (Inspector badge) or 2nd tap (Bundle NFC tag).
- `POST /api/v1/qc/inspections/:sessionId/submit`: Submits final inspection session with 5-way piece tallies, defect categorization, and requirement notes.

### 4. Independent QC Staff Management (`/api/v1/qc-staff`)
- `GET /api/v1/qc-staff`: Retrieves all QC inspectors (supports `?status=ACTIVE` and search filters).
- `POST /api/v1/qc-staff`: Registers a new QC staff member with unique Staff ID and NFC card binding.
- `PUT /api/v1/qc-staff/:id`: Updates inspector profile, contact details, or assigned factory unit.
- `DELETE /api/v1/qc-staff/:id`: Soft-deactivates or deletes an inspector profile.

### 5. Order Traceability Matrix (`/api/v1/production-orders/:id/traceability`)
- `GET /api/v1/production-orders/:id/traceability`: Returns full shift matrix (Section 3A), staff rosters (Section 3B), worker bundle history (Section 3C), and QC inspected bundles (Section 3D).

---

## 🖨 Production Print Sheets & Manufacturing Travel Documents

**TEXNEX** features industrial print templates built for garment shop floors:

### 1. Production Plan & 14-Column QC Allocation Travel Sheet
- Accessible directly from the Planning Center via **"Print Plan"** (`ProductionPlanPrintModal`).
- Formats: **A4 Landscape**, **A4 Portrait**, **A3 Large Format**.
- **Branding**: Contains the official DASA Tech emblem, `"TEXNEX" SMART GARMENTS`, and factory identification.
- **Dedicated 14-Column QC Roster**: Staff Name, Staff ID, RFID/NFC ID, Machine/Position, Factory, Unit, Hall, Floor, Line, Assigned Shift, Shift Start Time, Shift End Time, Production Plan, and Allocation Date.

### 2. Multi-Format Order Reports (Reports A - F)
- Accessible from Order Traceability via **"Print Reports (A-F)"** (`PrintOrderReportDialog`):
  - **Report A**: Order Master Summary & Executive Sign-off.
  - **Report B**: Shift-Wise Production & Operator Accountability.
  - **Report C**: Machine Downtime & Line Efficiency Analysis.
  - **Report D**: Inline QC Audit & Piece Verification Log.
  - **Report E**: Full Bundle Travel Ticket & Stage Accountability.
  - **Report F**: Complete End-to-End Order Dossier.

---

## ⚡ Developer Setup & Quick Start

### Prerequisites
- **Node.js**: `v18.0.0` or higher
- **Package Manager**: `npm` (v9+) or `pnpm`
- **Database**: PostgreSQL (Neon Serverless PostgreSQL or local instance)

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

### 2. Backend Initialization & Database Sync

```bash
cd Backend
npm install
npx prisma generate
npx prisma db push
npm run build
```

---

### 3. Frontend Initialization

```bash
cd ../frontend
npm install
npm run build
```

---

### 4. Running the Development Services

#### Terminal 1 — Start Backend Server:
```bash
cd Backend
npm run dev    # Hot-reload development server (tsx watch)
# OR: npm run start  (runs compiled dist/server.js)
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

## 🌿 Git Branch & Collaboration Workflow

The repository uses **`main`** as the primary integration and production branch:

- **Primary Branch**: `main`

### Pushing Changes:
Always verify your current branch before pushing:
```powershell
git branch
git pull origin main
git push origin main
```

> [!NOTE]
> If `git push origin main` fails with `! [rejected] (fetch first)`, run `git pull origin main` before attempting to push.

---

## 🛠 Troubleshooting & Maintenance FAQ

| Issue / Error | Root Cause | Verified Solution |
| :--- | :--- | :--- |
| **`git push origin main` rejected (`fetch first`)** | Local `main` is behind remote `origin/main`. | Run `git pull origin main`, resolve any changes, and `git push origin main`. |
| **Neon Console `Refused to apply style / 404 / 429`** | CDN asset failure or rate-limiting on Neon's web portal (`console.neon.tech`). | The Postgres database is healthy. Query directly via Backend API, `psql`, or the SQL Editor tab in Neon. |
| **Attendance Calendar defaulting to past month (e.g. July 2026)** | Hardcoded initial month state in calendar component. | Resolved: defaults to active ERP date (November 2026) with `[Job Start]` and `[Today]` quick-jump buttons. |
| **IoT tap checkout times showing UTC instead of IST** | Timestamps formatted using client local machine time or raw ISO string without timezone offset. | Resolved: all dates normalized using `formatTimeToIST` / `formatDateTimeToIST` via `Asia/Kolkata` (+05:30). |
| **`ERR_CONNECTION_REFUSED` on port 5000** | Backend daemon process was stopped or server host restarted. | Run `cd Backend; npm run start`. Verify with `curl http://localhost:5000/health`. |
| **WebSocket Connection Failed (`ws://localhost:5000`)** | WebSocket upgrade blocked or client set to websocket transport only. | Client is configured with `transports: ["polling", "websocket"]`. Ensure port 5000 is open. |
| **QC Inspector not showing in shift table** | Inspection session had not yet been created or was assigned to a different shift ID. | Resolved: all active QC staff are pre-populated with shift production bundles ready for inline inspection. |
| **TypeScript `.find()` runtime errors** | Null/undefined array access on empty dataset. | Resolved: guarded all `.find()` calls with `(arr || []).find(...)`. |

---

<div align="center">
  <img src="frontend/public/dasa-mark.png" width="48" height="48" alt="DASA Tech" />
  <p><strong>"TEXNEX" Smart Garments ERP Platform</strong></p>
  <p>© 2026 Powered by DASA Tech Software Solutions. All rights reserved.</p>
</div>

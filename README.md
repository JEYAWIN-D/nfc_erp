# 🏭 Dasa Garments ERP (FactoryOS)
### Next-Gen Smart Factory ERP, Shift-Wise Production Monitoring & Quality Control (QC) Execution System

FactoryOS is an enterprise-grade Smart Manufacturing Execution System (MES) and Garments ERP designed for high-volume apparel manufacturing. Built with **React 19**, **Node.js / Express**, **Prisma ORM**, **PostgreSQL (Neon)**, **Socket.IO**, and **Tailwind CSS**, it integrates real-time RFID/NFC hardware card readers, centralized dynamic shift management, production planning, machine telemetry, and random inline quality control.

---

## 📌 Table of Contents

- [🚀 Executive Overview & Key Highlights](#-executive-overview--key-highlights)
- [🔄 Core System Workflows & Architecture](#-core-system-workflows--architecture)
  - [1. Production & Planning Order Flow](#1-production--planning-order-flow)
  - [2. Centralized Shift-Wise Production Monitoring](#2-centralized-shift-wise-production-monitoring)
  - [3. Integrated Quality Control (QC) & 2-Tap RFID Workflow](#3-integrated-quality-control-qc--2-tap-rfid-workflow)
- [🧩 Modules Overview](#-modules-overview)
  - [Frontend Modules](#-frontend-modules)
  - [Backend Modules](#-backend-modules)
- [🛠 Tech Stack](#-tech-stack)
- [📂 Repository Architecture](#-repository-architecture)
- [🗄 Database Models & Neon PostgreSQL Schema](#-database-models--neon-postgresql-schema)
- [🌐 REST API Reference](#-rest-api-reference)
- [🖨 Production Print Sheets & Official Reports](#-production-print-sheets--official-reports)
- [⚡ Quick Start Guide](#-quick-start-guide)
  - [1. Clone & Configure Environment](#1-clone--configure-environment)
  - [2. Backend Setup & Database Migration](#2-backend-setup--database-migration)
  - [3. Frontend Setup](#3-frontend-setup)
  - [4. Running the Development Servers](#4-running-the-development-servers)
- [❓ Troubleshooting](#-troubleshooting)

---

## 🚀 Executive Overview & Key Highlights

FactoryOS delivers complete, real-time shop-floor traceability across 500+ sewing machines, operators, and bundles:

1. **Centralized Shift-Wise Production Monitoring**:
   - Dynamic Shift Master with unlimited shifts (General, Morning, Evening, Night, and cross-midnight overnight shifts).
   - Real-time Shift Monitoring Dashboard with 7 live KPIs (Active Output, Target, Efficiency %, On-Duty Workers, Running Machines, Downtime, Defect Rates).
   - Live Factory Hierarchy Drilldown: `Factory → Unit → Floor → Hall → Line/Row (A1, A2...) → Machine → Operator → Order → Bundle`.
   - Flexible shift scheduling supporting **Scenarios A through F** (Single Shift, Multi-Shift, Alternating Day/Night, Operation-Based, Staff-Based, Machine-Based).
   - Real-time worker reallocation with duplicate and shift conflict prevention.
   - Machine stoppage and downtime management with breakdown categories and resolution logs.
   - 12-section shift handover reporting with incoming supervisor digital acknowledgement.

2. **Complete Integrated Quality Control (QC) Management System**:
   - **Independent QC Staff Management**: Dedicated management for 50+ QC inspectors, completely decoupled from sewing operators, tracking unique Staff IDs, RFID/NFC cards, designations, and factory units.
   - **Planning Order-Integrated QC Allocation**: When planning an order, QC allocation is directly synchronized with the order's planned shift, floor, room, row, and exact machine positions (`A1`, `A2`, `A3`...) from Step 1.
   - **1-Click Planned Positions Selection**: Instantly select all machine positions used by the active operations of the planning order, with live QC coverage indicators (100% Covered, Partial, None).
   - **RFID / IoT 2-Tap Workflow**:
     - *First Tap*: QC Inspector taps badge to authenticate, view active bundles, and check assigned line positions.
     - *Second Tap*: Inspector scans bundle NFC tag to record random inline inspection results, defects by severity (Minor, Major, Critical), and route to rework if needed.
   - **Complete QC Allocation CRUD & Audit Trail**: Swap inspectors, transfer locations, change responsibilities, and log full audit histories without losing historical inspection records.
   - **Official 14-Column Production Plan Print Sheet**: Multi-format print layout (A4 Landscape, A4 Portrait, A3 Landscape) displaying comprehensive QC staff allocation roster.

3. **Smart Production Planning Center**:
   - Two-step planning architecture: **Step 1: Production Staff Allocation** and **Step 2: QC Staff Allocation**.
   - Interactive factory visual seating grid mapping rows (`Row A`, `Row B`...) and seats (`A1`, `A2`, `A3`...).
   - One-click **Auto-Plan** engine matching operator skill ratings and machine capabilities.
   - Real-time bundle generation and IoT publishing.

4. **IoT & RFID/NFC Telemetry**:
   - Live hardware integration supporting barcode scanners, RFID readers, and pulse counters.
   - Real-time WebSocket event streaming via Socket.IO with automatic HTTP long-polling fallback.

---

## 🔄 Core System Workflows & Architecture

### 1. Production & Planning Order Flow

```text
[Production Order Created] ──► [Bundle Generation (RFID Tag)] ──► [Planning Center]
                                                                        │
        ┌───────────────────────────────────────────────────────────────┴──────────────────────────────┐
        ▼                                                                                              ▼
[Step 1: Operation Routing & Production Allocation]                           [Step 2: QC Staff Allocation (Synchronized)]
• Assign Operations (Collar, Sleeve, Hemming)                                 • Auto-inherits Planned Order Shift
• Allocate Machines & Operators to Seats (A1, A2...)                          • Auto-detects Planned Floor, Room, Row & Positions
• Conflict & Double-Booking Prevention                                        • Assigns Inspectors to Locations (A1-A4...)
        │                                                                                              │
        └───────────────────────────────────────┬──────────────────────────────────────────────────────┘
                                                ▼
                                    [Publish Plan to Floor / IoT]
                                                │
                                    [Live Floor Execution]
```

### 2. Centralized Shift-Wise Production Monitoring

```text
[Shift Master (SH-A, SH-B, SH-C)] ──► [Shift Scheduler (Scenarios A - F)]
                                                 │
                                                 ▼
[Live Shift Dashboard & KPI Engine] ◄── [Factory Hierarchy Drilldown]
• Active Output & Targets               • Factory → Unit → Floor → Hall
• Real-Time Efficiency %                • Line / Row (A1-A10)
• Worker Attendance & Reallocation      • Machine Telemetry & Active Bundle
• Machine Downtime & Alerts             • Real-Time Defect Counter
                                                 │
                                                 ▼
[Shift Handover Protocol] ────────────► [Multi-Format Shift Production Reports]
• 12 Detailed Sections                  • A4 Landscape / Portrait
• Outgoing Supervisor Sign-off          • A3 Floor Master Roster
• Incoming Supervisor Acknowledgement   • Thermal Slip Format
```

### 3. Integrated Quality Control (QC) & 2-Tap RFID Workflow

```text
[Inspector Approaches Station] ──► [1st Tap: Inspector Card (NFC-QC-1004)]
                                                │
                                                ▼
                                   [Authentication & Roster Check]
                                   • Displays Assigned Shift & Planned Row/Positions
                                   • Loads Order Bundles in Progress
                                                │
                                                ▼
                                   [2nd Tap: Bundle Card (RFID Tag)]
                                                │
                                                ▼
                                   [Live Random Inspection Screen]
                                   • Input Checked Qty, Passed, Defective, Rework
                                   • Log Defects (Category, Severity: Minor/Major/Critical)
                                   • Defect Garment Location & Root Cause
                                                │
                                                ▼
                                   [Inspection Session Stored]
                                   • If Defective: Bundle Routed to Rework Queue
                                   • Real-Time Analytics & Audit History Updated
```

---

## 🧩 Modules Overview

### 🎨 Frontend Modules

Location: `frontend/src/features/`

| Module | Route / Feature Folder | Description |
| :--- | :--- | :--- |
| **Shift Management & Monitoring** | `shift/` (`/shifts`) | Centralized shift management, live factory hierarchy drilldown, shift comparison cards, downtime management, 12-section shift handovers, and multi-format shift reporting. |
| **Production Planning Center** | `planning/` (`/planning/center`) | Visual capacity planning, operation routing sequence, worker/machine seating grid, auto-plan wizard, and 14-column QC print modal. |
| **QC Staff Allocation** | `planning/components/QC*` | Location-based QC inspector allocation synchronized with planning order shift, floor, room, row, and planned machine positions. |
| **Quality Control (QC)** | `qc/` (`/qc`) | Live inspection interface, RFID 2-tap session tracker, defect logging, rework queue, and QC performance reporting. |
| **QC Staff Management** | `qc-staff/` (`/qc-staff`) | Independent registry and CRUD for 50+ quality inspectors, RFID badge assignment, designations, and unit allocations. |
| **Live Factory & 3D Layout** | `factory/`, `factory-layout/` | Real-time floor layout visualizer with machine seating status (running, idle, offline, maintenance), worker attendance, and line progress. |
| **Production Orders** | `production-order/` (`/production-orders`) | Order lifecycle management, buyer details, delivery deadlines, target quantities, and order completion tracking. |
| **Bundle Management** | `bundle/`, `tag-workflow/` | Batch/bundle generation, RFID/NFC tag workflow, bundle barcode printing, and progression tracker. |
| **Machines & Types** | `machine/` (`/machines`) | Machine master inventory, maintenance scheduling, status monitoring, and machine category specifications. |
| **Worker Management** | `worker/` (`/workers`) | Operator database, skill matrix, grade ratings (A/B/C), and employment details. |
| **Attendance & Clocking** | `attendance/` (`/attendance`) | RFID terminal clock-in / clock-out tracking, daily attendance sheets, and presence validation. |
| **Departments & Rooms** | `department/` (`/departments`) | Factory building, floor, room, and line structural hierarchy. |
| **IoT Hardware & Demo** | `iot/`, `iot-demo/` | Terminal scan simulator, live IoT pulse events, and hardware reader configuration. |
| **Reports & Analytics** | `reports/` (`/reports`) | Production analytics, efficiency metrics, line output summaries, and PDF/Excel export. |

---

### ⚙️ Backend Modules

Location: `Backend/src/modules/`

| Module | Route Endpoint | Description |
| :--- | :--- | :--- |
| **Shift & Monitoring** | `/api/v1/shifts` | Shift master CRUD, monitoring dashboard, live hierarchy, staff rosters, bundle tracking, downtime logging, alerts, handovers, and shift comparison reports. |
| **QC Management** | `/api/v1/qc` | Inspector allocation, swap inspector, transfer location, audit trail, NFC 2-tap inspection sessions, defect logging, and rework workflows. |
| **QC Staff** | `/api/v1/qc-staff` | Independent QC inspector CRUD, unique staff IDs, designation management, and RFID badge linking. |
| **Production Planning** | `/api/v1/planning` | Planning metrics, live planning resources, auto-planning execution, and IoT publishing. |
| **Production Order** | `/api/v1/production-orders` | Production order CRUD, style linking, planned quantity calculations, and status progression. |
| **Bundle & Stage Log** | `/api/v1/bundles` | Bundle lifecycle, RFID tag associations, piece counting, and immutable stage completion logs. |
| **Machine & Machine Type** | `/api/v1/machines` | Machinery inventory, status transitions, position mapping (room, row, position index), and maintenance logs. |
| **Worker & Attendance** | `/api/v1/workers`, `/api/v1/attendance` | Worker profiles, NFC badge tap processing, shift attendance, and daily hour logs. |
| **Hardware Terminals & IoT** | `/api/v1/terminals`, `/api/v1/iot` | Barcode/NFC reader endpoints, pulse inputs, and bundle advance simulation. |
| **Factory Hierarchy** | `/api/v1/floors`, `/api/v1/departments` | Floor plans, room boundaries, line allocations, and factory spatial mapping. |
| **WebSocket Engine** | `ws://localhost:5000` | Socket.IO server broadcasting real-time events (`bundle.updated`, `machine.running`, `attendance.in`, `qc.completed`). |

---

## 🛠 Tech Stack

### Backend
* **Runtime**: Node.js 18+ & TypeScript
* **Framework**: Express.js
* **Database**: PostgreSQL (Hosted on Neon DB)
* **ORM**: Prisma ORM v7
* **Real-time Server**: Socket.IO Server (with WebSockets & HTTP polling fallback)
* **Authentication**: JWT & Bcrypt password hashing
* **Validation**: Zod schema validation
* **Document Generation**: PDFKit & ExcelJS

### Frontend
* **Framework**: React 19 & TypeScript
* **Build Tool**: Vite v8
* **Styling**: Tailwind CSS & Lucide React
* **State & Data Fetching**: TanStack React Query v5 & Zustand
* **Real-time Client**: Socket.IO Client
* **HTTP Client**: Axios with global interceptors
* **Notifications**: Sonner

---

## 📂 Repository Architecture

```text
nfc_erp/
├── Backend/                         # Express + Prisma Backend Service
│   ├── prisma/
│   │   ├── schema.prisma            # Comprehensive Prisma PostgreSQL schema
│   │   ├── migrations/              # Database migration scripts
│   │   └── seed.ts                  # Factory, shift, machine & worker seeders
│   ├── src/
│   │   ├── config/                  # Environment and database client configuration
│   │   ├── middleware/              # Auth, error handling, and validation middlewares
│   │   ├── modules/                 # 22 Domain modules
│   │   │   ├── shift/               # Shift master, monitoring, downtime, handovers
│   │   │   ├── qc/                  # QC allocation, inspection sessions, defect tracking
│   │   │   ├── qc-staff/            # Independent QC inspector management
│   │   │   ├── planning/            # Planning center, auto-plan, resource allocations
│   │   │   ├── production-order/    # Orders, styles, targets
│   │   │   ├── bundle/              # Bundles, RFID tagging, stage logs
│   │   │   ├── machine/             # Machines, types, position indices
│   │   │   ├── worker/              # Workers, skill matrix, employee IDs
│   │   │   ├── attendance/          # RFID attendance tap processing
│   │   │   ├── iot/                 # Hardware terminals, advance bundle simulation
│   │   │   └── websocket/           # Central Socket.IO event broadcaster
│   │   ├── routes/                  # Express API route aggregator
│   │   ├── app.ts                   # Express application setup
│   │   └── server.ts                # HTTP & Socket.IO server bootstrap
│   ├── package.json
│   └── tsconfig.json
│
├── frontend/                        # React 19 + Vite Web Application
│   ├── src/
│   │   ├── features/
│   │   │   ├── shift/               # Shift monitoring dashboard, hierarchy, modals
│   │   │   ├── planning/            # Planning center, seating grid, QC allocation
│   │   │   │   ├── components/      # QCStaffAllocationModal, PrintModal, Wizard
│   │   │   │   └── utils/           # planningQCUtils (planned position detection)
│   │   │   ├── qc/                  # QC inspection screen, defect management, reports
│   │   │   ├── qc-staff/            # QC staff roster and CRUD operations
│   │   │   ├── factory/             # 2D/3D Live factory floor visualizer
│   │   │   ├── production-order/    # Production orders and status views
│   │   │   ├── bundle/              # Bundle tracking and tag assignment
│   │   │   └── machine/             # Machine master and maintenance views
│   │   ├── components/              # Shared UI design system (buttons, modals, tables)
│   │   ├── services/                # Axios API client and Socket.IO service
│   │   ├── lib/                     # Utility helpers (cn, formatters)
│   │   ├── App.tsx                  # Root layout & route configuration
│   │   └── main.tsx                 # React DOM mount point
│   ├── package.json
│   ├── vite.config.ts
│   └── tsconfig.json
│
└── README.md                        # Complete project documentation
```

---

## 🗄 Database Models & Neon PostgreSQL Schema

The database runs on **Neon PostgreSQL** managed via Prisma ORM. Key entity relationships:

```mermaid
erDiagram
    ProductionOrder ||--o{ Bundle : "contains"
    ProductionOrder ||--o{ QCStaffAllocation : "allocated_to"
    ProductionOrder ||--o{ ShiftSchedule : "scheduled_in"
    
    Shift ||--o{ ShiftSchedule : "defines"
    Shift ||--o{ QCStaffAllocation : "assigns"
    Shift ||--o{ ShiftDowntime : "records"
    Shift ||--o{ ShiftHandover : "handed_over"
    
    QCStaff ||--o{ QCStaffAllocation : "assigned_to"
    QCStaff ||--o{ QCInspectionSession : "conducts"
    QCStaffAllocation ||--o{ QCInspectionSession : "inspects_under"
    
    Bundle ||--o{ QCInspectionSession : "inspected"
    QCInspectionSession ||--o{ QCDefectRecord : "logs"
    
    Floor ||--o{ Room : "contains"
    Room ||--o{ Machine : "houses"
    Machine ||--o{ Assignment : "allocated_to"
    Worker ||--o{ Assignment : "assigned"
    Worker ||--o{ Attendance : "clocks"
```

### Core Schema Models:
- **`Shift`**: Shift Master (Name, Start/End time, breaks, working hours, grace period, overtime, supervisor).
- **`ShiftSchedule`**: Scheduling rules for Scenarios A through F (Daily, Weekly, Alternating).
- **`ShiftDowntime`**: Stoppage logging (Machine, line, category, reason, downtime minutes, resolution).
- **`ShiftHandover`**: Complete 12-section shift handover log with supervisor sign-offs.
- **`QCStaff`**: Dedicated quality inspector roster (unique `staffId`, `nfcCardId`, designation, unit).
- **`QCStaffAllocation`**: Project assignment linking QC staff to `productionOrderId`, `shiftId`, `floorId`, `roomId`, `machineArea`, and array of `positions` (`A1`, `A2`...).
- **`QCStaffAllocationHistory`**: Complete audit trail of swaps, location transfers, and supervisor approvals.
- **`QCInspectionSession`**: Individual random inspection session capturing checked, passed, defective, rework, and rejected quantities.
- **`QCDefectRecord`**: Granular defect tracking (category, severity: `MINOR`, `MAJOR`, `CRITICAL`, garment location, description).

---

## 🌐 REST API Reference

### 1. Shift Management & Production Monitoring (`/api/v1/shifts`)
- `GET /api/v1/shifts`: Get all configured shifts.
- `POST /api/v1/shifts`: Create a new shift definition.
- `GET /api/v1/shifts/monitoring/dashboard`: Live shift monitoring KPIs (shiftId, date).
- `GET /api/v1/shifts/monitoring/hierarchy`: Real-time floor drilldown hierarchy (Factory &rarr; Machine).
- `GET /api/v1/shifts/monitoring/staff`: Shift-wise worker roster with attendance status.
- `GET /api/v1/shifts/monitoring/bundles`: Shift-wise active orders and bundle outputs.
- `GET /api/v1/shifts/monitoring/qc`: Shift-wise defect counts, pass rates, and inspection counts.
- `POST /api/v1/shifts/monitoring/reallocate-staff`: Transfer worker across shifts with duplicate prevention.
- `POST /api/v1/shifts/monitoring/downtime`: Log machine stoppage / downtime event.
- `POST /api/v1/shifts/monitoring/handovers`: Submit 12-section shift handover report.
- `POST /api/v1/shifts/monitoring/handovers/:id/acknowledge`: Incoming supervisor acknowledgement.
- `GET /api/v1/shifts/monitoring/report`: Generate comprehensive shift production & QC report data.

### 2. Quality Control & Inspector Allocations (`/api/v1/qc`)
- `GET /api/v1/qc/allocations?productionOrderId=:id`: List active QC allocations for an order.
- `POST /api/v1/qc/allocations`: Allocate QC staff to an order location (shift, floor, room, row, positions, responsibilities).
- `PUT /api/v1/qc/allocations/:id`: Update QC allocation details.
- `POST /api/v1/qc/allocations/:id/swap`: Swap inspector with mandatory audit reason.
- `POST /api/v1/qc/allocations/:id/transfer`: Transfer inspector location with audit reason.
- `DELETE /api/v1/qc/allocations/:id`: Remove QC allocation while preserving historical inspections.
- `POST /api/v1/qc/tap`: First-tap or second-tap RFID card event.
- `POST /api/v1/qc/inspections/:sessionId/submit`: Submit random inspection results with defects.

### 3. Independent QC Staff Management (`/api/v1/qc-staff`)
- `GET /api/v1/qc-staff`: List all QC inspectors (supports `?status=ACTIVE`).
- `POST /api/v1/qc-staff`: Register a new QC inspector.
- `PUT /api/v1/qc-staff/:id`: Edit inspector details.
- `DELETE /api/v1/qc-staff/:id`: Deactivate or delete an inspector.

---

## 🖨 Production Print Sheets & Official Reports

FactoryOS includes built-in print templates formatted for manufacturing shop floors:

1. **Production Plan & 14-Column QC Allocation Sheet** (`ProductionPlanPrintModal`):
   - Formats: **A4 Landscape**, **A4 Portrait**, **A3 Landscape**.
   - Includes:
     - Production Order Details (Order #, Buyer, Style, Delivery Date, Target Pieces).
     - **Dedicated 14-Column QC Roster**: QC Staff Name, Staff ID, RFID Card ID, Machine / Positions (`A1, A2...`), Factory, Unit, Hall, Floor, Row Location, Shift, Start Time, End Time, Production Plan, Allocation Date.
     - Production Sewing Line Operations & Operator Assignments.
     - Production Target vs. Real-Time Execution progress bar.
     - Official Sign-off blocks for Planning Manager, Production Supervisor, and QC Manager.

2. **Official Shift Production & QC Report** (`ShiftReportPrintModal`):
   - Formats: **A4 Landscape**, **A4 Portrait**, **A3 Master**, **Thermal Slip**.
   - Includes Shift KPIs, Line-by-Line output, downtime breakdowns, defect Pareto analysis, and supervisor handover sign-offs.

---

## ⚡ Quick Start Guide

### 1. Clone & Configure Environment

```bash
git clone https://github.com/JEYAWIN-D/nfc_erp.git
cd nfc_erp
```

#### Backend `.env` (`Backend/.env`)
```env
PORT=5000
DATABASE_URL="postgresql://<user>:<password>@<neon-db-host>/neondb?sslmode=require"
JWT_SECRET="your_secure_jwt_secret"
NODE_ENV="development"
```

#### Frontend `.env` (`frontend/.env`)
```env
VITE_API_URL="http://localhost:5000"
VITE_WS_URL="http://localhost:5000"
```

---

### 2. Backend Setup & Database Migration

```bash
cd Backend
npm install
npm run prisma:generate
npm run prisma:migrate
npm run build
```

---

### 3. Frontend Setup

```bash
cd ../frontend
npm install
npm run build
```

---

### 4. Running the Development Servers

#### Terminal 1 — Start Backend Server:
```bash
cd Backend
npm run start
# Server listens on port 5000 (0.0.0.0:5000)
# WebSocket initialized on ws://localhost:5000
```

#### Terminal 2 — Start Frontend Application:
```bash
cd frontend
npm run dev
# Frontend web application launches at http://localhost:5173
```

---

## ❓ Troubleshooting

| Issue | Cause | Solution |
| :--- | :--- | :--- |
| **`ERR_CONNECTION_REFUSED` on port 5000** | Backend server stopped or restarted. | Start backend via `cd Backend; npm run start`. Verify `http://localhost:5000/health`. |
| **WebSocket Connection Failed (`ws://localhost:5000`)** | WebSocket upgrade blocked or client set to websocket only. | Client now uses `transports: ["polling", "websocket"]`. Ensure backend is running. |
| **Prisma Query Error / Enum Mismatch** | PostgreSQL enum types out of sync with Prisma schema. | Run `npx prisma db push` or verify enum definitions in Neon DB. |
| **Bundle Advance 400 Bad Request** | Assigned worker had not tapped IN for the day. | Automatically resolved: backend now auto-records morning IN attendance for simulation. |
| **Vite 500 on Modal Reload** | Missing explicit `import React` in JSX files. | Resolved: all modal components explicitly import `React`. Run `npx tsc -b`. |

---

🤝 **Maintained by the Dasa Garments ERP Engineering Team**

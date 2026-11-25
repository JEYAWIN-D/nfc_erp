# 🏛️ "TEXNEX" Smart Garments ERP — Enterprise System Architecture

**Company:** DASA Tech Software Solutions  
**Product:** "TEXNEX" Smart Garments ERP  
**System Architecture Specification Document**  
**Version:** 2.0.0 (Enterprise Refactored Edition)  
**Date:** November 2026

---

## 1. Executive Architecture Overview

**"TEXNEX" Smart Garments ERP** is an enterprise-grade Apparel Manufacturing Execution System (MES), Dynamic Shift Production Monitoring, and Inline Quality Control (QC) platform designed for high-scale garment manufacturing facilities. It controls shop-floor operations spanning 500+ sewing machines, multi-tier operator skill allocations, cross-midnight shift schedules, and physical NFC/RFID bundle workflows.

The system is architected as a **high-throughput, decoupled multi-tier distributed application** pairing a real-time reactive React 19 frontend with an asynchronous Node.js Express domain engine, powered by PostgreSQL (Neon) via Prisma ORM v7 and dual-channel WebSocket telemetry via Socket.IO.

```mermaid
flowchart TD
    subgraph ClientLayer["🖥️ Presentation & Client Layer (React 19 + Vite 8)"]
        UI_Web["Enterprise Web Portal (Management, Planning, Monitoring)"]
        UI_Floor["Shop-Floor Terminals (Operator Tablets & QC Kiosks)"]
        UI_TV["Live Factory 2D Grid / Large Display Dashboard"]
    end

    subgraph StateLayer["⚡ Client State & Cache Layer"]
        RQ["TanStack React Query v5 (Server State Cache)"]
        ZU["Zustand Stores (Auth, Dashboard, Live Telemetry)"]
        WS_Client["Socket.IO Client (Bi-directional Event Streaming)"]
    end

    subgraph GatewayLayer["🛡️ API Gateway & Security Layer (Express 5)"]
        CORS["CORS & Helmet Security"]
        AuthMiddleware["JWT Bearer Authentication & RBAC"]
        RateLimit["Rate Limiting & Request Sanitization"]
        RouteRegistry["Domain Route Registry (/api/v1/*)"]
    end

    subgraph DomainLayer["⚙️ Domain Services & Application Core (Node.js + TS)"]
        PlanningSvc["Planning & Routing Engine"]
        ShiftSvc["Dynamic Shift Master & Handover Service"]
        IdleGovSvc["Factory-Wide Idle Governance Engine"]
        QCSvc["Independent QC Roster & AQL 2-Tap Service"]
        BundleSvc["Progressive Bundle & Stage Log System"]
        IoTSvc["Edge Hardware Adapter & Heartbeat Monitor"]
        ReportSvc["PDFKit & ExcelJS Document Generator"]
    end

    subgraph PersistenceLayer["🗄️ Persistence & Infrastructure Layer"]
        Prisma["Prisma ORM v7 (Connection Pool & Query Engine)"]
        Postgres["Neon Serverless PostgreSQL (ACID Compliant)"]
        SocketServer["Socket.IO WebSocket Server (Pub/Sub Cluster)"]
    end

    ClientLayer --> StateLayer
    StateLayer --> GatewayLayer
    GatewayLayer --> DomainLayer
    DomainLayer --> PersistenceLayer
    PersistenceLayer -.->|"Real-Time Push Events"| WS_Client
```

---

## 2. Multi-Tier Layer Breakdown

### Layer 1: Presentation & User Experience Layer
- **Framework**: React 19 with TypeScript 5.8, bundled with Vite 8.
- **Styling Architecture**: Tailwind CSS with custom design tokens adhering to the corporate dark/light palette, optimized for industrial ambient lighting on shop floors.
- **Component Design System**: Headless Radix UI primitives encapsulated with consistent corporate styling (`@/components/ui`), centralized modal wrappers, and localized feature components.
- **Micro-Slices**: Page layouts separated into top-level navigation, collapsible navigation bar, shift selection ribbon, and context-aware workspace views.

### Layer 2: Client State & Communication Layer
- **Server Cache State**: TanStack React Query v5 with optimistic updates, stale-while-revalidate invalidation, and automated query keys (`["production-orders"]`, `["shifts"]`, `["qc-staff"]`).
- **Global Reactive State**: Minimal Zustand stores (`useAuthStore`, `useDashboardStore`, `useSidebarStore`, `useNotificationStore`) managing session identity, live alerts, and dashboard filters.
- **Real-Time Subscription**: Native Socket.IO client streaming hardware taps, machine seating changes, and quality defect alerts.

### Layer 3: API Gateway & Security Layer
- **Routing Engine**: Modular Express.js router mounted at `/api/v1` with strict separation between public authentication/edge endpoints and protected business domain routes.
- **Middleware Pipeline**:
  1. `Helmet`: Comprehensive HTTP header hardening.
  2. `CORS`: Whitelisted domain origins with credential support.
  3. `Compression`: Gzip compression for high-volume JSON payloads.
  4. `Morgan`: Structured industrial HTTP request logging.
  5. `RateLimiter`: DoS prevention on public endpoints (`/auth/login`, `/iot/scan`).
  6. `requireAuth`: JWT verification with active user claim resolution.
  7. `errorHandler`: Global catch-all converting uncaught exceptions into standardized `ApiError` payloads.

### Layer 4: Domain Service & Business Logic Layer
The backend is structured strictly around **Domain-Driven Design (DDD)** concepts. Each domain module maintains encapsulation over its business rules:
- **Controllers**: Handle HTTP serialization, parse parameters, validate DTO schemas using Zod, and dispatch to services.
- **Services**: Execute domain algorithms (SMV line balancing, shift overlap validation, idle enforcement, bundle progression).
- **Repositories**: Encapsulate Prisma queries, transactions, and aggregate computations.
- **DTOs & Validators**: Enforce contract integrity at boundary interfaces.

### Layer 5: Data Persistence & Infrastructure Layer
- **Database Engine**: Neon Serverless PostgreSQL with pooled connection management.
- **Data Access**: Prisma ORM v7 with strictly typed models, explicit relation mappings, indexed lookup keys, and automated migration versioning.
- **Document Export Services**: Native vector PDF generation using `pdfkit` / `pdfkit-table` for factory travel tickets, routing slips, and Excel production reports using `exceljs`.

---

## 3. Core Manufacturing Workflow Architectures

### A. Factory-Wide Idle Governance Principle (Deterministic Zero-Ghost Law)
A core industrial invariant of the TEXNEX platform is **Zero-Ghost Production**:
$$\text{Factory Operating State} = \begin{cases} \text{ACTIVE}, & \text{if } \exists \text{ ProductionOrder with } status \in \{\text{RUNNING}, \text{IN\_PROGRESS}\} \\ \text{IDLE}, & \text{otherwise} \end{cases}$$

```mermaid
stateDiagram-v2
    [*] --> EvaluatingOrders
    EvaluatingOrders --> FactoryActive : Active Orders > 0
    EvaluatingOrders --> FactoryIdle : Active Orders == 0

    state FactoryIdle {
        MachinesStandby : 0 Active Machines (Gray Outlined Seats)
        WorkersStandby : 0 Active Operators (Standby Pool)
        BundlesStandby : 0 In-Progress Bundles
        BannerVisible : Display Amber Idle Warning Banner
    }

    state FactoryActive {
        MachinesRunning : Scheduled Machines Engaged
        WorkersOperating : Operators Clocked at Workstations
        BundlesAdvancing : Live Stage Logs & Piece Counts Active
        LiveMetrics : Hourly OEE & Line Balancing Live
    }

    FactoryActive --> FactoryIdle : All Orders Completed or Paused
    FactoryIdle --> FactoryActive : New Order Released to Production
```

### B. Shift-Isolated Production Planning Engine
Garment factories maximize heavy machinery return on capital by operating in 2 or 3 shifts daily:
- **Morning Shift (A)**: e.g. 06:00 – 14:00
- **Evening Shift (B)**: e.g. 14:00 – 22:00
- **Overnight Shift (C)**: e.g. 22:00 – 06:00 (crosses midnight boundary)

```text
┌────────────────────────────────────────────────────────────────────────┐
│                      PLANNING DRAFT ISOLATION KEY                      │
│                  key = `${orderId}_shift_${shiftId}`                   │
├────────────────────────────────────────────────────────────────────────┤
│ • Shift A Plan: PO-101 + Shift A  ==>  Routing Seq A (14 Machines)     │
│ • Shift B Plan: PO-101 + Shift B  ==>  Routing Seq B (10 Machines)     │
│ • Shift C Plan: PO-101 + Shift C  ==>  Routing Seq C (8 Machines)      │
└────────────────────────────────────────────────────────────────────────┘
```
1. **Dynamic Shift Master**: Shift hours are configurable; cross-midnight math uses date normalization:
   $$\Delta t = (t_{end} < t_{start}) ? (t_{end} + 24 - t_{start}) : (t_{end} - t_{start})$$
2. **1-Click Routing Duplication**: Planners can replicate complex 20-step routing sequences across shifts without manual re-entry, subsequently adjusting machine seating and worker skill assignments.
3. **Shift Handover Protocol**: Shift supervisors record work-in-progress (WIP), defective pieces, and machine downtime notes before signing off electronically.

### C. Independent Quality Control (QC) Ecosystem & 2-Tap RFID Workflow
Unlike basic ERPs that treat QC as an operator sub-attribute, TEXNEX maintains an **independent quality control organization**:
- 50+ Quality Inspectors managed under a separate administrative registry (`QCStaff`).
- Dedicated NFC cards, inspector badge numbers, and line allocation schedules.
- Direct synchronization with planned lines, rows, rooms, and seat positions (`A1, A2, B1...`).

```mermaid
sequenceDiagram
    autonumber
    actor Inspector as QC Inspector (RFID Badge)
    participant Reader as IoT / NFC Terminal
    participant Backend as TEXNEX QC Service
    participant DB as PostgreSQL Database
    participant LiveWS as Live Telemetry (WebSocket)

    Inspector->>Reader: Tap 1: Inspector Badge
    Reader->>Backend: POST /api/v1/qc/tap { rfid: "BADGE-102" }
    Backend->>DB: Verify QC Staff & Current Shift Allocation
    DB-->>Backend: Inspector Approved (Assigned to Line A, Seats A1-A5)
    Backend-->>Reader: Session Initialized (Inspector Profile & Targets)

    Inspector->>Reader: Tap 2: Bundle NFC Card
    Reader->>Backend: POST /api/v1/qc/tap { bundleTag: "BND-4091" }
    Backend->>DB: Fetch Bundle History & Operation Specs
    DB-->>Backend: Return Inspection Form (Target AQL Sample Size)
    Backend-->>Reader: Display Inspection Form (Checked, Pass, Defect, Rework)

    Inspector->>Reader: Submit Inspection Counts & Defect Types
    Reader->>Backend: POST /api/v1/qc/inspections
    Backend->>DB: Store QC Inspection Log & Calculate Defect Rate
    Backend->>LiveWS: Broadcast "qc:inspection-logged"
    LiveWS-->>Inspector: UI Updated with Quality Audit Trail
```

### D. Progressive Bundle System (PBS) & Piece Accounting
Apparel manufacturing moves in progressive bundles with travel tickets:
1. **Bundle Generation**: Automatically computed based on order total quantity and bundle lot size (e.g. 10,000 units in lots of 50 = 200 bundles).
2. **Standard Minute Value (SMV) Tracking**: Each operation in the routing sequence holds an SMV value. Cycle time is tracked per bundle:
   $$\text{Efficiency \%} = \frac{\text{Pieces Produced} \times \text{SMV}}{\text{Operators Clocked} \times \text{Elapsed Minutes}} \times 100$$
3. **Immutable Stage Logs**: Every advance through an operation generates an immutable `StageLog` record with operator ID, machine ID, start timestamp, end timestamp, and piece count.

---

## 4. Real-Time Telemetry & WebSocket Event Architecture

TEXNEX utilizes Socket.IO for sub-100ms real-time event streaming between hardware terminals, the central server, and supervisory displays:

| Event Identifier | Direction | Payload Schema | Purpose |
| :--- | :--- | :--- | :--- |
| `terminal:scan` | Terminal &rarr; Server | `{ terminalId, cardId, timestamp }` | NFC badge or bundle tag scan from edge terminal |
| `bundle:stage-update` | Server &rarr; Clients | `{ bundleId, orderId, operationId, status, pcs }` | Updates bundle card status across line monitoring boards |
| `machine:status-change`| Server &rarr; Clients | `{ machineId, seatNumber, status, operatorId }` | Colors seat icon in 2D factory grid (Running, Idle, Error) |
| `qc:inspection-logged` | Server &rarr; Clients | `{ qcCheckId, lineId, defects, reworkCount }` | Increments live defect counters and triggers alerts |
| `factory:idle-state` | Server &rarr; Clients | `{ isIdle: boolean, activeOrders: number }` | Governs factory-wide idle banner and seat borders |
| `shift:handover` | Server &rarr; Clients | `{ shiftId, outgoingSupervisor, summary }` | Notifies line supervisors of shift transition |

---

## 5. Security, RBAC & Data Protection

1. **Authentication**: Stateless JSON Web Tokens (JWT) issued upon verified bcrypt password hash comparison.
2. **Role-Based Access Control (RBAC)**:
   - `ADMIN`: Full administrative privileges across all modules, settings, and audits.
   - `MANAGER`: Production planning, order creation, shift scheduling, and reporting.
   - `SUPERVISOR`: Line monitoring, operator seating allocation, and shift handover.
   - `QC_INSPECTOR`: Access to QC inspection forms, defect logging, and AQL terminals.
   - `OPERATOR`: Terminal clock-in and bundle scanning access only.
3. **Edge Terminal Isolation**: Shop-floor IoT terminals run in restricted kiosk view without access to administrative routes or financial settings.
4. **Data Protection**: Strict foreign key constraints and transaction boundaries ensure no orphaned bundles or corrupt routing sequences can occur.

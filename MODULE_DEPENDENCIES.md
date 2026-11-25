# 🔗 "TEXNEX" Smart Garments ERP — Enterprise Module Dependencies

**Company:** DASA Tech Software Solutions  
**Product:** "TEXNEX" Smart Garments ERP  
**Domain Dependency Matrix & Interface Contracts**  
**Version:** 2.0.0 (Enterprise Refactored Edition)  
**Date:** November 2026

---

## 1. Domain Architecture Dependency Overview

The TEXNEX platform coordinates 29 backend domain modules and 22 frontend feature slices. To prevent spaghetti dependencies and circular references, the system enforces a **unidirectional dependency hierarchy**:

```mermaid
graph TD
    subgraph CoreFoundations["Level 0: Core Infrastructure & Master Data"]
        Auth["Auth & User Management"]
        Factory["Factory & Floor Layout"]
        Department["Department Master"]
        Shift["Dynamic Shift Master"]
        MachineType["Machine Types & Specs"]
        Machine["Machine Master & Seating"]
        Worker["Worker Master & Skills"]
        QCStaff["QC Staff Master"]
        Tag["NFC / RFID Tag Master"]
    end

    subgraph ProductionExecution["Level 1: Manufacturing Operations & Workflow"]
        ProdOrder["Production Orders"]
        Operation["Garment Operations & SMV"]
        Planning["Shift-Isolated Planning Center"]
        Bundle["Progressive Bundle System (PBS)"]
        Assignment["Worker-Machine Seating Allocation"]
        Attendance["NFC Attendance Tracking"]
    end

    subgraph MonitoringQuality["Level 2: Shop Floor Telemetry & Quality Assurance"]
        IoT["IoT Bridge & Hardware Taps"]
        Terminal["Shop-Floor Terminals"]
        QC["Inline QC & 2-Tap RFID"]
        QCCheck["QC Check Records & AQL"]
        StageLog["Immutable Stage Logs"]
        LiveFactory["2D Visual Factory Floor Grid"]
        IdleGov["Factory-Wide Idle Governance"]
    end

    subgraph AggregationReporting["Level 3: Reporting & Executive Intelligence"]
        Dashboard["Executive Real-Time Dashboard"]
        Reports["PDFKit & ExcelJS Production Reports"]
        WebSocket["WebSocket Telemetry Cluster"]
    end

    CoreFoundations --> ProductionExecution
    ProductionExecution --> MonitoringQuality
    MonitoringQuality --> AggregationReporting
```

---

## 2. Backend Domain Module Dependency Matrix

The table below catalogs all 29 backend modules, listing their Prisma model interactions, module dependencies, and real-time WebSocket event broadcasts:

| Backend Domain Module | Database Entities Accessed | Consumed Modules | Exported Interface / Endpoints | Broadcasted Socket Events |
| :--- | :--- | :--- | :--- | :--- |
| **`auth`** | `User`, `Role` | `config/prisma` | `/api/v1/auth/*` | — |
| **`factory`** | `Factory`, `Building` | `config/prisma` | `/api/v1/factory/*` | — |
| **`floor`** | `Floor`, `Room` | `factory` | `/api/v1/floors/*` | — |
| **`room`** | `Room`, `FactoryRow` | `floor` | `/api/v1/rooms/*` | — |
| **`factory-row`** | `FactoryRow`, `Workstation` | `room` | `/api/v1/factory-rows/*` | — |
| **`department`** | `Department` | `config/prisma` | `/api/v1/departments/*` | — |
| **`shift`** | `Shift`, `ShiftHandover` | `config/prisma` | `/api/v1/shifts/*` | `shift:handover` |
| **`machine-type`**| `MachineType` | `config/prisma` | `/api/v1/machine-types/*` | — |
| **`machine`** | `Machine`, `Workstation` | `machine-type`, `factory-row` | `/api/v1/machines/*` | `machine:status-change` |
| **`worker`** | `Worker`, `Skill` | `department` | `/api/v1/workers/*` | — |
| **`attendance`** | `Attendance`, `Worker` | `worker`, `shift` | `/api/v1/attendance/*` | `attendance:clock-in` |
| **`operation`** | `Operation`, `MachineType`| `machine-type` | `/api/v1/operations/*` | — |
| **`production-order`**| `ProductionOrder`, `Style`| `department` | `/api/v1/production-orders/*` | `order:status-change`, `factory:idle-state` |
| **`bundle`** | `Bundle`, `StageLog` | `production-order`, `tag` | `/api/v1/bundles/*` | `bundle:stage-update` |
| **`tag`** | `Tag`, `Bundle`, `Worker` | `config/prisma` | `/api/v1/tags/*` | — |
| **`planning`** | `ProductionOrder`, `PlanItem`, `Assignment` | `production-order`, `shift`, `worker`, `machine`, `qc-staff` | `/api/v1/planning/*` | `planning:updated` |
| **`assignment`** | `Assignment`, `Machine`, `Worker` | `planning`, `shift` | `/api/v1/assignments/*` | `assignment:changed` |
| **`qc-staff`** | `QCStaff`, `QCAllocation` | `shift`, `factory-row` | `/api/v1/qc-staff/*` | `qc-staff:allocated` |
| **`qc`** | `QCCheck`, `QCStaff`, `Bundle` | `qc-staff`, `bundle`, `shift` | `/api/v1/qc/*`, `/api/v1/qc/tap` | `qc:inspection-logged` |
| **`qc-check`** | `QCCheck`, `Defect` | `qc` | `/api/v1/qc-checks/*` | — |
| **`stage-log`** | `StageLog` | `bundle`, `worker`, `machine` | `/api/v1/stage-logs/*` | `stage-log:appended` |
| **`iot`** | `Terminal`, `Tag`, `Machine`| `terminal`, `bundle`, `qc` | `/api/v1/iot/*` | `terminal:scan` |
| **`terminal`** | `Terminal`, `Workstation` | `config/prisma` | `/api/v1/terminals/*` | `terminal:heartbeat` |
| **`live-factory`**| `Machine`, `Assignment`, `Worker` | `machine`, `assignment`, `production-order` | `/api/v1/live-factory/*` | `live-factory:refresh` |
| **`dashboard`** | Aggregated Views & Counts | `production-order`, `bundle`, `worker`, `machine`, `qc` | `/api/v1/dashboard/*` | — |
| **`reports`** | Historical Views & Stats | All domain services | `/api/v1/reports/*` | — |
| **`table`** | `WorkTable` | `department` | `/api/v1/tables/*` | — |
| **`workstation`** | `Workstation`, `Machine` | `machine`, `factory-row` | `/api/v1/workstations/*` | — |
| **`websocket`** | Shared Pub/Sub Hub | Socket.IO Server Engine | Reusable Broadcast Helpers | All listed broadcast events |

---

## 3. Frontend Feature Slices & Backend API Mapping

The table below maps each frontend feature slice to its backend endpoints, React Query caching keys, and reactive Zustand stores:

| Frontend Feature | Primary Backend Endpoints | TanStack Query Keys | Reactive Stores Used | Key User Interactions |
| :--- | :--- | :--- | :--- | :--- |
| **`planning`** | `/api/v1/planning`, `/api/v1/production-orders`, `/api/v1/qc-staff` | `["planning", orderId]`, `["production-orders"]` | `useAuthStore` | Shift tabs, operation routing, machine seating, 1-click copy routing, publish |
| **`shift`** | `/api/v1/shifts`, `/api/v1/shifts/:id/handover` | `["shifts"]`, `["shift-handover"]` | `useDashboardStore` | Shift master setup, cross-midnight monitoring, handover supervisor sign-off |
| **`qc`** | `/api/v1/qc`, `/api/v1/qc/tap`, `/api/v1/qc-checks` | `["qc-inspections"]`, `["qc-checks"]` | `useNotificationStore` | 2-Tap RFID inspection, defect severity entry (Minor/Major/Critical), AQL check |
| **`qc-staff`** | `/api/v1/qc-staff`, `/api/v1/qc-staff/allocations` | `["qc-staff"]`, `["qc-allocations"]` | — | 50+ inspector roster, shift-wise seat position mapping, swap inspector |
| **`factory`** | `/api/v1/live-factory`, `/api/v1/dashboard/live-floor` | `["live-floor"]`, `["factory-data"]` | `useDashboardStore` | 2D visual factory grid, real-time machine seating status, idle governance banner |
| **`production-order`**| `/api/v1/production-orders` | `["production-orders"]` | — | Order intake, style assignment, status progression (`DRAFT` &rarr; `RUNNING` &rarr; `DONE`) |
| **`bundle`** | `/api/v1/bundles`, `/api/v1/bundles/print` | `["bundles", orderId]` | — | Bundle batch generation, lot splitting, barcode/NFC ticket generation |
| **`worker`** | `/api/v1/workers`, `/api/v1/skills` | `["workers"]`, `["skills"]` | — | Operator profile, NFC badge assignment, skill matrix grade (A/B/C) |
| **`machine`** | `/api/v1/machines`, `/api/v1/machine-types` | `["machines"]`, `["machine-types"]` | — | Equipment register, row seating assignment, maintenance state |
| **`attendance`** | `/api/v1/attendance`, `/api/v1/attendance/today` | `["attendance"]` | — | Daily attendance, punch logs, shift-wise presence tracking |
| **`iot`** | `/api/v1/iot/scan`, `/api/v1/terminals` | `["terminals"]` | — | Shop-floor terminal kiosk, hardware tap simulator, heartbeat telemetry |
| **`reports`** | `/api/v1/reports/production`, `/api/v1/reports/pdf` | `["reports"]` | — | Production efficiency exports, defect summaries, Excel/PDF download |
| **`settings`** | `/api/v1/auth/me`, `/api/v1/auth/login` | `["user-profile"]` | `useAuthStore` | Authentication, dark/light theme toggle, password management |

---

## 4. Critical Isolation Guarantees

### 1. Shift-Isolated Production Draft Invariant
The Planning Center isolates production planning drafts using composite keys:
```typescript
const draftStorageKey = `${productionOrderId}_shift_${shiftId}`;
```
- A plan created for Shift A does not overwrite or mutate Shift B or Overnight Shift C.
- When an operator is assigned to Machine `A1` in Shift A, Machine `A1` remains independently assignable to another operator in Shift B.
- Shift supervisor handovers transfer operational work-in-progress without altering planned routing structures.

### 2. Factory-Wide Idle Governance Cascade
The factory-wide idle governance rule acts as an application-wide circuit breaker:
```mermaid
flowchart LR
    Orders[Production Orders Query] -->|Active Orders == 0| GovRule{Idle Governance}
    GovRule -->|Zero Active| SeatUI[Seats Render Dashed Gray 0/N]
    GovRule -->|Zero Active| WorkerUI[Workers Display Standby 0]
    GovRule -->|Zero Active| BundleUI[Bundles Suppressed 0 Running]
    GovRule -->|Zero Active| BannerUI[Render Amber Factory Idle Banner]
    GovRule -->|Zero Active| DBFilter[Suppress Ghost Active Records in API]
```
- The backend `dashboard.repository.ts` and `live-factory.service.ts` inspect active orders before returning counts. If 0 active orders exist, active machine and bundle counts are strictly forced to 0.
- The frontend `LiveFactoryPage.tsx` checks `activeOrders.length === 0` and renders the amber idle banner while setting machine active status to 0.

### 3. Independent Quality Inspector Isolation
- `Worker` and `QCStaff` are stored in separate database tables (`workers` vs `qc_staff`).
- Stitching operator skill grade changes do not affect QC certifications.
- QC Inspector allocations are mapped dynamically per shift to sewing lines, enabling flexible inspector rotation across lines without disrupting operator seating arrangements.

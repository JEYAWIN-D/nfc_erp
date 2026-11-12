# 04 - Functional & Database Integrity Audit Report

**Audit Version**: V1.0  
**Application**: FactoryOS  
**Execution Stage**: STAGE 4 - Functional & Database Testing  
**Date**: 2026-11-10  

---

## 1. Module-by-Module Functional Inspection

| Module | Core Functional Workflows | Validation Status | Duplicate Submission Protection | Error Handling |
| :--- | :--- | :--- | :--- | :--- |
| **Department** | Create, List, GetById, Update, Delete | **PASS** (Zod validated) | Unique code constraint on DB | Returns 500 instead of 400 on invalid payload |
| **Machine & Types** | Register Machine, Assign Room, Status Toggle | **PASS** (Zod validated) | Unique machineCode constraint | Missing schema validation on machine-type |
| **Worker & Skills** | Register Worker, Assign Skills, Grade Mapping | **PASS** (Zod validated) | Unique workerCode & rfidCardId | Proper uniqueness violation handling |
| **Shift** | Create Shift, Define Working Hours & Breaks | **PASS** (Zod validated) | Unique shiftCode | Working |
| **Assignment** | Map Worker ↔ Machine ↔ Terminal ↔ Shift | **PASS** (Zod validated) | Needs concurrency check on same machine/shift | Active assignment overlap prevention active |
| **Attendance** | NFC Tap Attendance Clock-in / Clock-out | **PASS** (Zod validated) | Debounce required for rapid repeated taps | WebSocket broadcast triggers on tap |
| **Production Order** | Order Creation, Target Quantities, Due Dates | **PASS** (Zod validated) | Unique orderNumber | Status flow verified (PLANNED -> IN_PROGRESS -> COMPLETED) |
| **Bundle & Tags** | Auto-generate Bundles, Tag RFID binding | **PASS** (Zod validated) | Unique bundleNumber | Strict piece quantity tracking |
| **Stage Log** | Immutable Stage Progression (Scan In / Out) | **PASS** (Zod validated) | Protected by sequential status checks | Correct timestamping |
| **QC Check** | Inspect Bundles, Log Defect Categories, Rework | **PASS** (Zod validated) | Unit tested in `qc-check.service.test.ts` | Complete pass/fail calculation |
| **Reports** | Aggregate KPIs, Excel & PDF Generation | **PASS** | Read-only aggregations | ExcelJS & PDFKit streams verified |
| **IoT Telemetry** | Scan Events, Telemetry Pulses, Real-Time Sync | **PASS** (Zod validated) | Unit tested in `iot.service.test.ts` | Broadcasts over Socket.IO room `factory` |

---

## 2. Database Integrity & Indexing Audit

### 2.1 Model Relationships & Referential Integrity
- **Engine**: PostgreSQL 16
- **Foreign Key Constraints**: Fully declared in `schema.prisma`.
  - Deleting a department with active machines is blocked (foreign key constraint violation).
  - Deleting a machine with active attendances is blocked.
  - Bundles cascade correctly to `ProductionOrder`.

### 2.2 Missing Database Indexes (Performance Bottleneck BUG-008)
PostgreSQL requires explicit indexes on foreign keys to prevent sequential table scans during joins and where clauses. Currently, **zero** non-unique indexes exist.

#### High-Impact Indexes Required:
1. `attendances`:
   - `@@index([workerId, tapTime])`
   - `@@index([machineId, tapTime])`
   - `@@index([shiftId])`
2. `bundles`:
   - `@@index([productionOrderId, status])`
   - `@@index([currentMachineId])`
   - `@@index([currentWorkerId])`
3. `bundle_stage_logs`:
   - `@@index([bundleId, scanTime])`
   - `@@index([terminalId, scanTime])`
4. `qc_check_logs`:
   - `@@index([bundleId, checkedAt])`
   - `@@index([status])`
5. `machine_status_events`:
   - `@@index([machineId, eventTimestamp])`
6. `assignments`:
   - `@@index([workerId, shiftId, status])`
   - `@@index([machineId, status])`

---

## 3. Transaction Safety & Concurrency

### 3.1 Idempotency in Production Operations
- **IoT Hardware Scans (`/api/v1/iot/scan`)**:
  Hardware terminals can bounce and send duplicate scan signals within milliseconds.
  - *Recommendation*: Add a deduplication window (e.g. 1500ms) on terminal ID + tag code before committing duplicate stage logs.
- **Attendance Tapping (`/api/v1/attendance/tap`)**:
  Rapid double-taps by an operator should be debounced so they do not produce duplicate clock-in records within the same minute.

---

## 4. Next Stage Transition
- **Completed**: Stage 4 (Functional & Database Audit)
- **Next Stage**: Stage 5 (API Audit)


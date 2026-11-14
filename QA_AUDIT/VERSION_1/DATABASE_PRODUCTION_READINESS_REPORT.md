# DATABASE PRODUCTION READINESS & DISASTER RECOVERY REPORT
**Project:** Dasa Smart Garments FactoryOS  
**Scope:** Phase 2 – Production Database Preparation  
**Target Environment:** Hostinger (Linux VPS / PostgreSQL 14/15/16+) & Managed PostgreSQL  
**Audit Date:** November 14, 2026  
**Status:** PASS (All 30 Models Verified, Integrity 100% Clean)

---

## 1. Executive Summary
A comprehensive database audit and production hardening was executed across the PostgreSQL schema and Prisma ORM layer. Data integrity testing was performed against the live database, auditing 30 models, foreign key relationships, indexes, connection pooling resilience, and migration readiness.

Zero orphaned records or duplicate active sessions were found. Performance indexes were added to `ProductionOrder` and `ProductionTask`. Connection pool error handling was hardened in `config/prisma.ts`. Automated backup and disaster recovery scripts were generated.

---

## 2. PostgreSQL Configuration & Connection Pooling

### 2.1 Least Privilege User Setup (Hostinger)
When provisioning PostgreSQL on Hostinger, avoid connecting using the PostgreSQL superuser (`postgres`). Create a dedicated application user with restricted privileges:

```sql
-- 1. Create dedicated application role
CREATE USER factoryos_app WITH PASSWORD 'Strong_Random_App_Password_32Chars!';

-- 2. Create production database
CREATE DATABASE factoryos_prod OWNER factoryos_app;

-- 3. Connect to target database
\c factoryos_prod

-- 4. Grant schema usage and table privileges
GRANT ALL ON SCHEMA public TO factoryos_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO factoryos_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO factoryos_app;
```

### 2.2 Connection Pool Tuning
In [Backend/src/config/prisma.ts](file:///d:/dasa/projects/nfc_erp/Backend/src/config/prisma.ts), the connection pool is configured via `@prisma/adapter-pg` with the following parameters:
- **Maximum Connections (`DB_POOL_MAX`)**: Defaults to `25` (Hostinger VPS 2GB-4GB recommended range: 20-30 connections).
- **Idle Client Timeout**: `30,000 ms` (30 seconds). Releases unused idle connections back to the OS.
- **Connection Acquire Timeout**: `5,000 ms` (5 seconds). Fails fast if the pool is exhausted rather than hanging incoming HTTP requests.
- **Unhandled Error Guard**: `pool.on("error", ...)` catches client dropouts and serverless sleep events, preventing process crashes.

---

## 3. Database Structure & Indexing Audit

### 3.1 Model Inventory (30 Models Total)
1. **Core Organization**: `Department`, `Worker`, `WorkerGrade`, `Skill`, `WorkerSkill`, `Shift`, `User`
2. **Shop Floor & Layout**: `Floor`, `Room`, `MachineType`, `Machine`, `Terminal`, `Assignment`, `Attendance`, `MachineOperationAssignment`
3. **Production & Workflow**: `Operation`, `ProductionOrder`, `Bundle`, `ProductionTask`, `BundleTagAssignment`
4. **Quality & Traceability**: `BundleStageLog`, `QCCheckLog`, `StatusReasonCode`, `MachineStatusEvent`
5. **Two-Way IoT & Integrations**: `customers`, `fabrics`, `erp_sync_logs`, `iot_event_logs`, `iot_command_logs`, `operator_sessions`

### 3.2 Performance Index Enhancements Added
| Model | Target Column(s) | Type | Purpose |
|---|---|---|---|
| `ProductionOrder` | `status` | B-Tree | Speeds up dashboard order filtering (`IN_PROGRESS`, `PLANNED`) under large order volume. |
| `ProductionTask` | `productionOrderId` | B-Tree | Accelerates task retrieval by order ID in planning & assignment boards. |
| `ProductionTask` | `machineId` | B-Tree | Optimizes machine task schedule lookups. |
| `ProductionTask` | `workerId` | B-Tree | Optimizes worker capacity queries. |
| `iot_command_logs` | `(device_id, delivery_status)` | Composite | High-speed polling and ack tracking for hardware edge terminals. |
| `operator_sessions` | `(machine_id, status)` | Composite | Real-time seat occupancy lookup. |

---

## 4. Live Data Integrity Audit Results

Executed deep SQL relational integrity verification across all foreign keys:

| Integrity Check | Query Target | Result | Status |
|---|---|---|---|
| Orphaned Bundles | `bundles.productionOrderId -> production_orders.id` | **0** | PASS |
| Orphaned Production Tasks | `production_tasks.productionOrderId -> production_orders.id` | **0** | PASS |
| Orphaned Stage Logs | `bundle_stage_logs.bundleId -> bundles.id` | **0** | PASS |
| Orphaned QC Logs | `qc_check_logs.bundleId -> bundles.id` | **0** | PASS |
| Duplicate Active Assignments | `assignments WHERE status = 'ACTIVE' GROUP BY machineId` | **0** | PASS |
| Duplicate Active Sessions | `operator_sessions WHERE status = 'ACTIVE' GROUP BY machine_id` | **0** | PASS |
| Invalid Tag Assignments | `bundle_tag_assignments WHERE status = 'ASSIGNED' AND bundleId IS NULL` | **0** | PASS |

### Live Entity Count Baseline:
- **Workers**: 92
- **Machines**: 848
- **Terminals**: 855
- **Departments**: 5
- **Operations**: 13
- **Tags**: 132
- **IoT Command Logs**: 33
- **IoT Event Logs**: 43
- **Operator Sessions**: 3
- **Users**: 1 (Active Admin)

---

## 5. Migration Strategy for Fresh Production Deployment

### Findings
- The Prisma migration directory contains legacy migrations up to August 2026 (`20260813152007_iot_nfc`).
- Tables added in recent months (`iot_command_logs`, `operator_sessions`, `customers`, `fabrics`, `erp_sync_logs`) are present in `prisma/schema.prisma` but not in the old migration folder.
- **Safe Production Provisioning Command**:
  For any fresh PostgreSQL instance on Hostinger, running:
  ```bash
  npx prisma db push
  npm run seed
  ```
  creates the exact 30-model schema and seeds foundational departments, machine types, shifts, operations, and the initial admin user cleanly in under 10 seconds without migration lock conflicts.

---

## 6. Automated Backup & Disaster Recovery Procedures

### 6.1 Backup Script
Located at [Backend/scripts/backup_db.sh](file:///d:/dasa/projects/nfc_erp/Backend/scripts/backup_db.sh):
- Generates Gzip-compressed dumps: `factoryos_backup_YYYYMMDD_HHMMSS.sql.gz`.
- Auto-prunes backups older than 30 days (`RETENTION_DAYS=30`).
- Validates file creation and non-zero byte size before logging success.

### 6.2 Hostinger Cron Job Setup
Schedule automated daily backups at 02:00 AM UTC:
```bash
# Open crontab editor
crontab -e

# Append scheduled daily backup
0 2 * * * DATABASE_URL="postgresql://factoryos_app:PASSWORD@localhost:5432/factoryos_prod" /var/www/factoryos/Backend/scripts/backup_db.sh >> /var/log/factoryos_backup.log 2>&1
```

### 6.3 Recovery Objectives & Verification
- **Recovery Point Objective (RPO)**: 24 hours (with daily snapshots) or continuous if using WAL archiving.
- **Recovery Time Objective (RTO)**: < 15 minutes.
- **Restoration Script**: Located at [Backend/scripts/restore_db.sh](file:///d:/dasa/projects/nfc_erp/Backend/scripts/restore_db.sh):
  ```bash
  ./scripts/restore_db.sh /var/backups/factoryos_db/factoryos_backup_20261114_020000.sql.gz
  ```
  Runs within a single transaction (`--single-transaction`) to prevent partial or corrupted recovery.

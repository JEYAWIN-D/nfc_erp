# 📁 "TEXNEX" Smart Garments ERP — Enterprise Folder Structure

**Company:** DASA Tech Software Solutions  
**Product:** "TEXNEX" Smart Garments ERP  
**Standardized Directory Specification & File Placement Guide**  
**Version:** 2.0.0 (Enterprise Refactored Edition)  
**Date:** November 2026

---

## 1. Root Repository Structure

The root directory maintains clear separation between server-side runtime, client-side application, and enterprise architectural documentation:

```text
TEXNEX/
├── Backend/                       # Express + Prisma Enterprise Application Core
│   ├── prisma/                    # Schema, Migrations & Database Seeding
│   ├── src/                       # Domain Modules, Config, Routes & Middleware
│   ├── tests/                     # Integration, Contract & Security Tests
│   ├── scripts/                   # Standalone Database & Maintenance Scripts
│   ├── package.json               # Backend Dependencies & NPM Scripts
│   └── tsconfig.json              # Backend TypeScript Configuration
│
├── frontend/                      # React 19 + Vite 8 Corporate Frontend
│   ├── public/                    # Static Assets (Logos, Icons, Audio)
│   ├── src/                       # Feature Slices, Components, App Router & Services
│   ├── package.json               # Frontend Dependencies & Build Scripts
│   ├── tsconfig.json              # Root TypeScript Configuration
│   ├── tsconfig.app.json          # Application TypeScript Config (Paths & Rules)
│   └── vite.config.ts             # Vite Bundler & Path Resolution Config
│
├── README.md                      # Primary Product Overview & Quick Start
├── PROJECT_ARCHITECTURE.md        # System Architecture & Multi-Tier Topology
├── FOLDER_STRUCTURE.md            # Standardized Directory Tree & File Placement
├── MODULE_DEPENDENCIES.md         # Domain & Feature Dependency Matrices
├── CODING_STANDARDS.md            # Corporate TypeScript & Development Standards
└── REFACTORING_CHANGELOG.md       # Incremental Refactoring Audit Trail
```

---

## 2. Backend Enterprise Modular Structure (`Backend/`)

The backend codebase is strictly organized around business domains, avoiding flat file clutter.

```text
Backend/
├── prisma/
│   ├── schema.prisma              # Neon PostgreSQL Relational Models (UNTOUCHED)
│   ├── seed.ts                    # Production Seeding Script
│   └── migrations/                # Historical Migration Delta Files
│
├── scripts/                       # Maintenance & Diagnostic Scripts
│   ├── assign-machines.ts         # Machine Seating Re-indexing Utility
│   ├── fix-machines.ts            # Machine Status Harmonization Script
│   └── load_benchmark.ts          # High-Concurrency Load Simulation Script
│
├── tests/                         # Automated Backend Test Suites
│   ├── advanced_resilience.test.ts # Failover & Connection Timeout Tests
│   ├── api_contract.test.ts       # REST Endpoint Schema Validation Tests
│   ├── database_integrity.test.ts # Foreign Key & Transaction Constraint Tests
│   └── security.test.ts           # JWT, RBAC & Parameter Injection Tests
│
└── src/
    ├── config/                    # Infrastructure & Third-Party Initializers
    │   ├── env.ts                 # Validated Environment Variable Schema
    │   └── prisma.ts              # Global Prisma Client Instance & Pooling
    │
    ├── constants/                 # Enterprise Application Constants
    │   ├── error-codes.ts         # Standardized Error Identifiers
    │   └── manufacturing.ts       # SMV Constants, Shift Defaults & Status Enums
    │
    ├── middleware/                # Express Request Interceptors
    │   ├── auth.middleware.ts     # JWT Authentication & Identity Resolution
    │   ├── error.middleware.ts    # Centralized Uncaught Exception Handler
    │   ├── logger.middleware.ts   # Industrial HTTP Request Logger
    │   └── validate.middleware.ts # Zod Schema Request Payload Validator
    │
    ├── modules/                   # Autonomous Business Domain Modules
    │   ├── assignment/            # Worker-to-Machine Assignments
    │   ├── attendance/            # NFC Clock-in & Operator Attendance
    │   ├── auth/                  # Identity, JWT & Password Security
    │   ├── bundle/                # Progressive Bundle System (PBS) & Stage Logs
    │   ├── dashboard/             # Aggregated Executive KPIs & Live Overview
    │   ├── department/            # Manufacturing Departments (Cutting, Stitching, Finishing)
    │   ├── factory/               # Factory Unit Configuration
    │   ├── factory-row/           # Sewing Line Rows (Line A, Line B...)
    │   ├── floor/                 # Multi-Story Floor Layouts
    │   ├── iot/                   # Edge Reader Ingestion & Heartbeat Bridge
    │   ├── live-factory/          # 2D Real-Time Factory Floor Grid Engine
    │   ├── machine/               # Machine Master, Serial Numbers & Seating
    │   ├── machine-type/          # Equipment Types (Single Needle, Overlock, Buttonhole)
    │   ├── operation/             # Garment Operations & SMV Master
    │   ├── planning/              # Shift-Isolated Production Planning Engine
    │   ├── production-order/      # Production Order Management & Status Lifecycle
    │   ├── qc/                    # Inline Quality Inspections, Defect Logging & AQL
    │   ├── qc-check/              # Historical Quality Check Audit Records
    │   ├── qc-staff/              # Independent 50+ QC Inspector Roster & Allocation
    │   ├── reports/               # Production, Quality & Efficiency Document Export
    │   ├── room/                  # Production Rooms & Work Areas
    │   ├── shift/                 # Dynamic Shift Master, Handover & Calculations
    │   ├── stage-log/             # Immutable Operation Progression Records
    │   ├── table/                 # Cutting & Inspection Work Tables
    │   ├── tag/                   # Physical NFC / RFID / Barcode Tag Registry
    │   ├── terminal/              # Physical Shop-Floor Touch Terminals
    │   ├── websocket/             # Centralized Socket.IO Event Broadcasting
    │   ├── worker/                # Operator Profiles, Skill Matrices & Badges
    │   └── workstation/           # Workstation Seating & Hardware Mapping
    │
    ├── routes/                    # API Route Aggregator & Gateway
    │   └── index.ts               # Versioned API Router (/api/v1/*)
    │
    ├── shared/                    # Cross-Module Enterprise Reusables
    │   ├── types/                 # Universal Response & Filter Types
    │   ├── utils/                 # Standardized ApiResponse & ApiError Utilities
    │   └── index.ts               # Shared Module Barrel Re-Export
    │
    ├── app.ts                     # Express Application Initialization & Middleware Chain
    └── server.ts                  # HTTP Server, Socket.IO Server & Graceful Shutdown
```

### Standard Internal Layout for Every Backend Module

Each domain module in `Backend/src/modules/<domain>/` adheres to the enterprise layered structure:

```text
Backend/src/modules/<domain>/
├── controller/                    # Express HTTP Request & Response Handlers
│   └── <domain>.controller.ts
├── service/                       # Pure Domain Business Logic & Calculations
│   └── <domain>.service.ts
├── repository/                    # Prisma Database Access & Query Abstractions
│   └── <domain>.repository.ts
├── routes/                        # HTTP Endpoint Definitions & Middleware Hooks
│   └── <domain>.routes.ts
├── validation/                    # Zod Request Validation Schemas
│   └── <domain>.validation.ts
├── dto/                           # Data Transfer Object Typings & Interfaces
│   └── <domain>.dto.ts
├── types/                         # Internal Domain Entity Types
│   └── <domain>.types.ts
└── index.ts                       # Public Module Barrel Re-Export
```

---

## 3. Frontend Enterprise Feature-Based Structure (`frontend/src/`)

The frontend maintains a clean, modular structure centered around business features:

```text
frontend/src/
├── app/                           # Core Application Wrappers & Routing
│   ├── providers/                 # React Query, Theme & Global Providers
│   │   ├── AppProviders.tsx       # Root Provider Composition Tree
│   │   └── index.ts
│   ├── router/                    # Route Definitions & Route Guards
│   │   ├── AppRouter.tsx          # Full Route Hierarchy & Lazy Loading
│   │   ├── guards.tsx             # ProtectedRoute & GuestRoute Handlers
│   │   └── index.ts
│   ├── layouts/                   # Shell Layouts (Dashboard & Auth)
│   │   ├── DashboardLayout.tsx    # Header, Sidebar, Shift Ribbon & Breadcrumb Shell
│   │   ├── AuthLayout.tsx         # Enterprise Branded Authentication Split-Screen
│   │   └── index.ts
│   └── index.ts
│
├── assets/                        # Static Branding & Icon Assets
│   ├── logo.svg                   # Vector Branding
│   ├── dasa_logo.png              # DASA Tech Software Solutions Corporate Brand
│   └── favicon.ico                # Application Browser Favicon
│
├── components/                    # Centralized Shared UI Components
│   ├── ui/                        # Headless Radix UI Primitives (Button, Dialog, etc.)
│   ├── common/                    # Common Badges, Status Chips, Page Headers, Loaders
│   ├── forms/                     # Form Input Fields, Selectors & Switches
│   ├── tables/                    # Enterprise Data Table Primitives & Pagination
│   ├── dialogs/                   # Confirmation & Action Modal Shells
│   └── index.ts
│
├── features/                      # Domain Feature Slices
│   ├── assignment/                # Operator-to-Machine Line Allocation
│   ├── attendance/                # Daily Operator Attendance & Clock-in
│   ├── bundle/                    # Progressive Bundle Management & Barcode Printing
│   ├── dashboard/                 # Executive Overview, Real-Time KPIs & OEE
│   ├── department/                # Department Management & Line Structure
│   ├── factory/                   # Factory Configuration & Unit Setup
│   ├── factory-layout/            # 2D Visual Plant Layout Configuration
│   ├── iot/                       # Hardware Terminals, Tap Simulation & Edge Readers
│   ├── iot-demo/                  # Interactive Hardware Simulation Kiosk
│   ├── machine/                   # Machinery Registry, Maintenance & Types
│   ├── operation/                 # Standard Garment Operations & SMV Master
│   ├── planning/                  # Shift-Isolated Planning Center & Board
│   ├── production-order/          # Production Orders Lifecycle & Progress
│   ├── qc/                        # Quality Inspections, Defect Matrix & 2-Tap Kiosk
│   ├── qc-staff/                  # Dedicated 50+ Quality Inspector Management
│   ├── reports/                   # Production Summaries & PDF/Excel Export
│   ├── settings/                  # User Authentication, Password & Preferences
│   ├── shift/                     # Dynamic Shift Master & Multi-Shift Monitoring
│   ├── tag-workflow/              # RFID Tag Life Cycle, Assignment & Reading
│   ├── terminal/                  # Shop-Floor Terminal Configuration
│   ├── user-management/           # Administrative User Accounts & RBAC
│   └── worker/                    # Stitching Operators, Skill Grades & Profiles
│
├── hooks/                         # Global Reusable React Hooks
│   ├── use-mobile.ts              # Responsive Screen Size Detection
│   ├── use-toast.ts               # Sonner Notification Wrapper
│   └── index.ts
│
├── lib/                           # Third-Party Utility Integrations
│   └── utils.ts                   # Tailwind `cn()` Class Merger Utility
│
├── services/                      # API & Networking Infrastructure
│   ├── api/                       # Axios Client & Interceptors
│   │   ├── axios.ts               # Base Axios Instance with Auth Token Interceptors
│   │   └── index.ts
│   ├── websocket/                 # Socket.IO Client Configuration
│   │   ├── socket.ts              # Auto-Reconnecting WebSocket Singleton
│   │   └── index.ts
│   ├── queryClient.ts             # TanStack React Query Configuration
│   └── index.ts
│
├── shared/                        # Legacy/Transitional Shared Utilities & Components
│   ├── components/                # LoadingScreen, Logo, ErrorBoundary, Breadcrumbs
│   ├── hooks/                     # useGlobalDataSync, useFactoryData
│   ├── types/                     # Shared Frontend Entity Types
│   └── utils/                     # Formatting Helpers, Constants, Date Utilities
│
├── stores/                        # Centralized Global Zustand State Stores
│   ├── useAuthStore.ts            # User Session, Token & Role Claims
│   ├── useDashboardStore.ts       # Active Date Range, Floor Filter & Shift Filter
│   ├── useNotificationStore.ts    # Toast Alerts & System Notifications
│   ├── useSidebarStore.ts         # Sidebar Expanded/Collapsed State
│   └── index.ts
│
├── types/                         # Global Application TypeScript Types
│   ├── auth.ts                    # Session & User Profile Interfaces
│   ├── manufacturing.ts           # Order, Shift, Machine, QC Status Enums
│   └── index.ts
│
├── App.css                        # Global Stylesheet
├── index.css                      # Tailwind Utility Declarations & Dark Mode Colors
└── main.tsx                       # React DOM Root Entry Point
```

### Standard Internal Layout for Every Frontend Feature Slice

Each feature inside `frontend/src/features/<feature>/` is organized into:

```text
frontend/src/features/<feature>/
├── components/                    # Feature-Specific Sub-Components & Panels
├── hooks/                         # Feature-Specific Custom React Hooks
├── services/                      # Axios API Calls for This Feature
├── store/                         # Feature-Specific Zustand Store (if needed)
├── types/                         # Feature-Specific TypeScript Interfaces
├── utils/                         # Feature-Specific Calculation Helpers
├── pages/                         # Feature Page-Level Components
│   └── <Feature>Page.tsx
└── index.ts                       # Feature Public API Barrel Re-Export
```

---

## 4. File Naming Conventions

| Artifact Type | File Naming Pattern | Example |
| :--- | :--- | :--- |
| **React Page Component** | `PascalCase` + `Page.tsx` | `PlanningCenterPage.tsx`, `ShiftsPage.tsx` |
| **React UI Component** | `PascalCase.tsx` | `SeatGrid.tsx`, `ShiftTabs.tsx`, `Button.tsx` |
| **React Custom Hook** | `camelCase` starting with `use` | `usePlanningDraft.ts`, `useShiftTimer.ts` |
| **Zustand State Store** | `use` + `PascalCase` + `Store.ts` | `useAuthStore.ts`, `useDashboardStore.ts` |
| **Backend Controller** | `<domain>.controller.ts` | `planning.controller.ts`, `shift.controller.ts` |
| **Backend Service** | `<domain>.service.ts` | `planning.service.ts`, `shift.service.ts` |
| **Backend Repository** | `<domain>.repository.ts` | `planning.repository.ts`, `shift.repository.ts` |
| **Backend Route File** | `<domain>.routes.ts` | `planning.routes.ts`, `shift.routes.ts` |
| **Backend DTO / Types** | `<domain>.dto.ts` or `<domain>.types.ts` | `planning.dto.ts`, `shift.types.ts` |
| **Backend Validator** | `<domain>.validation.ts` | `planning.validation.ts`, `shift.validation.ts` |
| **TypeScript Definition** | `kebab-case.d.ts` or `<name>.types.ts` | `manufacturing.types.ts`, `auth.types.ts` |
| **Barrel Re-export** | `index.ts` | `index.ts` |

---

## 5. File Placement Rules

1. **No Test or Diagnostic Scripts in Backend `src/`**: All test files live in `Backend/tests/` and maintenance scripts live in `Backend/scripts/`.
2. **Page Components vs UI Components**: Full-screen route targets belong in `features/<feature>/pages/` (or `features/<feature>/`), while reusable widgets belong in `features/<feature>/components/` or `@/components/common/`.
3. **No Cross-Feature Internal Imports**: A feature must never deep-import internal components of another feature (e.g. `import from "@/features/planning/components/internal/X"`). Features export their public interface via their root `index.ts`.
4. **Backend Modules Expose Public Interface**: Every domain module in `Backend/src/modules/<domain>/` must provide an `index.ts` re-exporting its router, service, and DTOs.

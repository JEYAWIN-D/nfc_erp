# 📐 "TEXNEX" Smart Garments ERP — Enterprise Coding Standards

**Company:** DASA Tech Software Solutions  
**Product:** "TEXNEX" Smart Garments ERP  
**Enterprise Code Quality, Architectural Conventions & Style Guide**  
**Version:** 2.0.0 (Enterprise Refactored Edition)  
**Date:** November 2026

---

## 1. Core Architectural Principles

1. **Zero-Regression Invariant**: Code reorganization must never alter business calculations, API endpoints, request/response formats, database models, or user interface presentation.
2. **Separation of Concerns**: Keep presentation, business logic, data access, and routing strictly decoupled across dedicated layers.
3. **Explicit Over Implicit**: Prefer descriptive identifier names, strongly typed interfaces, and clean barrel re-exports over magic strings or ambiguous shorthands.
4. **Single Source of Truth**: Centralize shared utilities, status definitions, error codes, and theme colors to avoid divergence.

---

## 2. TypeScript & Type Safety Guidelines

- **Strict Mode Enabled**: All code must compile under `strict: true` without type assertions (`as any`) or unhandled null/undefined values.
- **Naming Conventions**:
  - `PascalCase` for Interfaces, Type Aliases, Enums, and React Components.
  - `camelCase` for variables, properties, functions, methods, and hooks.
  - `UPPER_SNAKE_CASE` for global constant declarations.
- **Interface vs Type**:
  - Use `interface` for entity data models and extensible contracts.
  - Use `type` for unions, intersections, and mapped utility types.
- **Explicit Return Types**: All exported service methods, controller handlers, and utility functions must define explicit return types.

```typescript
// ✅ RECOMMENDED: Explicit types, structured DTO, and strong typing
export interface ShiftAllocationDto {
  shiftId: string;
  orderId: string;
  operationIds: string[];
  machineSeatAssignments: Record<string, string>; // seatNumber -> machineId
}

export async function computeShiftEfficiency(
  producedUnits: number,
  standardMinuteValue: number,
  clockedMinutes: number
): Promise<number> {
  if (clockedMinutes <= 0) return 0;
  return Number(((producedUnits * standardMinuteValue) / clockedMinutes * 100).toFixed(2));
}

// ❌ PROHIBITED: Untyped any, implicit returns, ambiguous abbreviations
export const calcEff = (p: any, s: any, m: any) => (p * s) / m * 100;
```

---

## 3. Frontend Architecture & React 19 Standards

### Component Structure
Each React component file should follow a standardized internal order:
1. External package imports (React, React Router, TanStack Query, Lucide icons).
2. Internal shared UI components & design system primitives.
3. Feature-specific hooks, services, and utilities.
4. TypeScript interface declarations for Props.
5. Component export (prefer named export or standard `export default`).
6. Sub-components or local helper constants.

```tsx
// ✅ RECOMMENDED: Structured React 19 Component Pattern
import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface MachineSeatCardProps {
  seatNumber: string;
  machineId?: string;
  operatorName?: string;
  isIdle: boolean;
  onAllocate: (seatNumber: string) => void;
}

export function MachineSeatCard({
  seatNumber,
  machineId,
  operatorName,
  isIdle,
  onAllocate,
}: MachineSeatCardProps) {
  const statusColor = useMemo(() => {
    if (isIdle) return "border-dashed border-border/60 bg-muted/20 text-muted-foreground";
    return "border-solid border-emerald-500/40 bg-emerald-500/10 text-emerald-400";
  }, [isIdle]);

  return (
    <div className={`flex flex-col p-3 rounded-lg border transition-all ${statusColor}`}>
      <div className="flex items-center justify-between">
        <span className="font-semibold text-sm">{seatNumber}</span>
        {isIdle ? <AlertTriangle className="w-4 h-4 text-amber-500" /> : <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
      </div>
      <p className="text-xs mt-1 truncate">{operatorName || "Unassigned"}</p>
      <Button size="sm" variant="outline" className="mt-2 text-xs" onClick={() => onAllocate(seatNumber)}>
        Configure Seat
      </Button>
    </div>
  );
}
```

### State Management Separation
- **Server Cache State**: Managed exclusively through TanStack React Query (`useQuery`, `useMutation`). Do not duplicate query results into local Zustand stores.
- **Client Session State**: Managed through lightweight Zustand stores (`useAuthStore` for tokens/roles, `useSidebarStore` for collapsed state).
- **Transient UI State**: Managed via standard React `useState` / `useReducer` inside components.

---

## 4. Backend Architecture & Express Domain Standards

### Layered Separation (Controller &rarr; Service &rarr; Repository)
- **Controller Layer**:
  - Handles incoming HTTP requests and extracts `req.params`, `req.query`, and `req.body`.
  - Validates payloads using Zod schemas.
  - Calls corresponding service methods.
  - Returns standard HTTP response codes (`200 OK`, `201 Created`, `400 Bad Request`, `404 Not Found`).
- **Service Layer**:
  - Contains all business logic, validation rules, line balancing formulas, and cross-module coordination.
  - Throws typed `ApiError` exceptions when business rules are violated.
  - Never accesses Express `req` or `res` objects directly.
- **Repository Layer**:
  - Direct database interaction via Prisma Client.
  - Manages transactions, aggregations, and pagination queries.

```typescript
// ✅ RECOMMENDED: Standard Backend Controller Pattern
import { Request, Response, NextFunction } from "express";
import { PlanningService } from "../service/planning.service";
import { ApiResponse } from "../../../shared/utils/api-response";

export class PlanningController {
  private service: PlanningService;

  constructor() {
    this.service = new PlanningService();
  }

  public getShiftPlan = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { orderId, shiftId } = req.params;
      const plan = await this.service.getShiftPlan(orderId, shiftId);
      ApiResponse.success(res, plan, "Shift plan retrieved successfully");
    } catch (error) {
      next(error);
    }
  };
}
```

---

## 5. Styling, Tailwind CSS & Responsive Guidelines

1. **Enterprise Color System**: Use semantic Tailwind classes rather than hard-coded hex values:
   - Primary: `bg-primary`, `text-primary-foreground`
   - Backgrounds: `bg-background`, `bg-card`, `bg-muted`
   - Borders: `border-border`, `border-border/60`
   - Industrial States: `text-emerald-400` (Running/Passed), `text-amber-400` (Idle/Warning), `text-rose-400` (Critical Defect)
2. **Accessible High-Contrast UI**: All text must maintain readable contrast ratios for factory floor terminal operators wearing protective gear.
3. **Responsive Viewport Support**:
   - Mobile & Barcode Terminals: 320px – 640px
   - Shop-Floor Kiosks & Tablets: 768px – 1024px
   - Desktop & Control Room Monitors: 1280px – 1920px+

---

## 6. Error Handling & Logging

1. **Standardized API Responses**:
   ```json
   {
     "success": true,
     "message": "Operation executed successfully",
     "data": { ... }
   }
   ```
2. **Standardized Error Payloads**:
   ```json
   {
     "success": false,
     "error": "BAD_REQUEST",
     "message": "Shift plan routing contains unallocated machines",
     "details": [ ... ]
   }
   ```
3. **No Uncaught Exceptions**: All asynchronous Express route handlers must catch errors or use an async boundary middleware to route exceptions to `error.middleware.ts`.

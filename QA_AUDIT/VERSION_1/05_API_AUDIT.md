# 05 - Exhaustive API Request & Response Audit Report

**Audit Version**: V1.0  
**Application**: FactoryOS  
**Execution Stage**: STAGE 5 - API Testing & Optimization  
**Date**: 2026-11-10  

---

## 1. API Architecture Overview

- **Base Endpoint**: `http://localhost:5000/api/v1`
- **Total Registered Endpoints**: 116 routes cataloged in [`API_ENDPOINT_REGISTER.csv`](file:///d:/dasa/projects/nfc_erp/QA_AUDIT/VERSION_1/API_ENDPOINT_REGISTER.csv)
- **Validation Engine**: Zod (v4.4.3)
- **Response Format**: JSON with standardized envelopes `{ success: boolean, data?: any, message?: string, error?: string }`

---

## 2. API Contract & Status Code Compliance Matrix

| HTTP Status | Expected Usage | Current Codebase Implementation | Compliance Status |
| :--- | :--- | :--- | :--- |
| **200 OK** | Successful read, list, update | Used across all `GET` and most `PUT` controllers | **COMPLIANT** |
| **201 Created** | Successful entity creation | Used in `create` controllers (`POST /departments`, etc.) | **COMPLIANT** |
| **204 No Content**| Successful deletion without body | `delete` endpoints currently return `200` with JSON | **ACCEPTABLE** |
| **400 Bad Request**| Client-side validation failure | Zod validation errors bypass 400 and throw to error handler | **DEFECT** (`BUG-006`) |
| **401 Unauthorized**| Missing or invalid JWT token | Implemented in `auth.middleware.ts` but middleware not applied | **DEFECT** (`BUG-001`) |
| **404 Not Found** | Resource or endpoint absent | Handled by express default 404 handler | **COMPLIANT** |
| **409 Conflict** | Unique constraint collision | Handled via Prisma unique error (`P2002`) in some services | **PARTIAL** |
| **429 Too Many Req**| Rate limit exceeded | Handled on `/iot` and `/qc-checks` | **PARTIAL** (`BUG-010`) |
| **500 Server Error**| Unhandled system failure | Currently returned for Zod validation errors due to missing handler | **DEFECT** (`BUG-006`) |

---

## 3. High-Priority API Defects

### 3.1 BUG-006: Zod Validation Errors Return HTTP 500
- **Observation**:
  Sending an invalid JSON body to `POST /api/v1/departments` returns:
  ```http
  HTTP/1.1 500 Internal Server Error
  Content-Type: application/json

  {
    "error": "[\n  {\n    \"code\": \"invalid_type\",\n    \"expected\": \"string\",\n    \"received\": \"undefined\",\n    \"path\": [\n      \"code\"\n    ],\n    \"message\": \"Required\"\n  }\n]"
  }
  ```
- **Root Cause**:
  [`Backend/src/app.ts`](file:///d:/dasa/projects/nfc_erp/Backend/src/app.ts#L20):
  ```typescript
  app.use((err: any, req: Request, res: Response, next: NextFunction) => {
    console.error(err);
    res.status(err.status || 500).json({ error: err.message || 'Internal server error' });
  });
  ```
  `ZodError` has no `status` property, defaulting to 500.
- **Fix**:
  Enhance error middleware in `app.ts` to inspect `err instanceof z.ZodError`:
  ```typescript
  if (err instanceof z.ZodError || err.name === 'ZodError') {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: err.errors ? err.errors.map(e => ({ path: e.path.join('.'), message: e.message })) : err.message,
    });
  }
  ```

### 3.2 Missing Pagination on Master Entity Lists
- **Observation**:
  `GET /api/v1/workers`, `GET /api/v1/machines`, `GET /api/v1/bundles`, `GET /api/v1/stage-logs` return unpaginated arrays.
- **Risk Under 500 Concurrent Users**:
  As factory data grows to tens of thousands of stage logs and bundles, unpaginated `findMany()` queries will saturate database memory, cause Node.js heap pressure, and cause API response times to exceed 2000ms.
- **Remediation**:
  Support `?page=1&limit=50` parameters with Prisma `skip` and `take`.

---

## 4. Next Stage Transition
- **Completed**: Stage 5 (API Audit)
- **Next Stage**: Stage 6 (Performance & 500 Concurrent User Load Audit)


# 03 - Comprehensive Security & Vulnerability Audit Report

**Audit Version**: V1.0  
**Application**: FactoryOS  
**Execution Stage**: STAGE 3 - Security Testing  
**Standards**: OWASP Top 10 (2021), OWASP ASVS 4.0, CWE/SANS Top 25  
**Date**: 2026-11-10  

---

## 1. OWASP Top 10 Vulnerability Assessment Matrix

| OWASP Category | Vulnerability Identified | Risk Level | Evidence / Affected Component | Remediation Required |
| :--- | :--- | :--- | :--- | :--- |
| **A01:2021 - Broken Access Control** | Unauthenticated API Routes | **CRITICAL** (CVSS 9.8) | All 76 endpoints in `Backend/src/routes/index.ts` lack `requireAuth` | Apply JWT middleware across all non-public routes |
| **A02:2021 - Cryptographic Failures** | Hardcoded JWT Secret Fallback | **HIGH** (CVSS 7.5) | `process.env.JWT_SECRET || "nfc_super_secret_key_2026"` in `auth.service.ts` | Enforce non-default `JWT_SECRET` in environment variables |
| **A03:2021 - Injection** | SQL Injection (Prisma) | **PASS** (Low Risk) | All database calls use Prisma Client parametrized queries | Maintain parameterized ORM queries; avoid `$queryRawUnsafe` |
| **A04:2021 - Insecure Design** | Absence of Rate Limiting on Sensitive APIs | **HIGH** (CVSS 7.3) | Only `/iot` and `/qc-checks` are rate limited in `app.ts` | Apply rate limiting to `/auth/login` (5 req / 15 min) and global rate limiter |
| **A05:2021 - Security Misconfiguration** | Permissive Wildcard CORS | **HIGH** (CVSS 7.5) | `app.use(cors())` in `Backend/src/app.ts` allows `*` origins | Whitelist specific trusted origins (e.g. `http://localhost:5173`) |
| **A05:2021 - Security Misconfiguration** | Raw Exception & Zod Leakage in Error Handler | **MEDIUM** (CVSS 5.3) | `app.use((err, req, res, next) => ...)` returns raw `err.message` | Sanitize production errors; do not expose stack traces or raw driver errors |
| **A07:2021 - Identification & Auth Failures** | Client-Side Auth Bypass | **HIGH** (CVSS 8.5) | `LoginPage.tsx` synthesizes demo admin token on API rejection | Require verified backend JWT signature |
| **A08:2021 - Software & Data Integrity** | Unpinned / Abandoned Dependency Risk | **LOW** (CVSS 3.1) | Several unvetted utility libraries | Run periodic dependency security scanning |
| **A09:2021 - Security Logging Failures** | Plaintext Token Dumps to Disk | **MEDIUM** (CVSS 6.5) | `auth.middleware.ts` writes raw bearer tokens to `auth-debug.log` | Sanitize logs; never log authentication tokens or passwords |
| **A10:2021 - Server-Side Request Forgery** | SSRF Vector | **PASS** (Low Risk) | Application does not fetch arbitrary external URLs | Retain current design |

---

## 2. In-Depth Vulnerability Analysis

### 2.1 SEC-001: Unprotected API Surface (CVSS 9.8 - CRITICAL)
- **Root Cause**:
  `requireAuth` was implemented in `Backend/src/middleware/auth.middleware.ts`, but never registered on the router in `Backend/src/routes/index.ts`.
- **Exploitation Impact**:
  Any remote attacker on the network can send HTTP requests:
  ```http
  DELETE /api/v1/departments/1 HTTP/1.1
  Host: localhost:5000
  ```
  The server deletes department 1 without verifying if the caller has an active session, admin role, or valid token.
- **Remediation**:
  1. Add `User` model to Prisma schema so tokens can be validated against legitimate accounts.
  2. Mount `/auth` routes (`/api/v1/auth/login`, `/api/v1/auth/register`).
  3. Apply `requireAuth` middleware to all routes except public endpoints (`/health`, `/`, `/api/v1/auth/login`).

### 2.2 SEC-002: Client-Side Auth Bypass in Frontend (CVSS 8.5 - HIGH)
- **Root Cause**:
  In [`frontend/src/features/settings/LoginPage.tsx`](file:///d:/dasa/projects/nfc_erp/frontend/src/features/settings/LoginPage.tsx#L31):
  ```typescript
  if (email === "admin@factory.com" || !err.response) {
    const mockUser = { id: 1, email: "admin@factory.com", name: "Factory Administrator", role: "admin" };
    login(mockUser, "demo-mock-jwt-token");
    navigate("/planning/center");
    return;
  }
  ```
- **Exploitation Impact**:
  Any user entering `admin@factory.com` with any password (even blank) bypasses the login barrier and receives full UI access to all protected screens. Combined with SEC-001, this allows unauthenticated users to perform real backend operations through the UI.
- **Remediation**:
  Remove the demo fallback once backend auth endpoints are mounted and verified.

### 2.3 SEC-003: Permissive Wildcard CORS Policy (CVSS 7.5 - HIGH)
- **Root Cause**:
  In [`Backend/src/app.ts`](file:///d:/dasa/projects/nfc_erp/Backend/src/app.ts#L10):
  ```typescript
  app.use(cors());
  ```
- **Remediation**:
  Configure strict CORS options:
  ```typescript
  const allowedOrigins = process.env.ALLOWED_ORIGINS 
    ? process.env.ALLOWED_ORIGINS.split(",") 
    : ["http://localhost:5173", "http://localhost:3000"];

  app.use(cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error("CORS policy violation: origin not allowed"));
      }
    },
    credentials: true,
  }));
  ```

---

## 3. Next Stage Transition
- **Completed**: Stage 3 (Security & Vulnerability Audit)
- **Next Stage**: Stage 4 (Functional and Database Audit)


# Change History & Engineering Audit Trail

**Audit Version**: V1.0  
**Application**: FactoryOS  
**Standard**: ISO/IEC 25010 Controlled Software Modifications  

---

## Modification Log

### [MOD-001] Fix Route Import Crash on Server Startup
- **Timestamp**: 2026-11-10T10:46:08+05:30
- **File**: [`Backend/src/routes/index.ts`](file:///d:/dasa/projects/nfc_erp/Backend/src/routes/index.ts#L6)
- **Bug ID**: `BUG-003`
- **Category**: Backend Runtime Crash
- **Severity**: CRITICAL
- **Reason**: The router crashed on startup with `TypeError: argument handler must be a function` because `index.ts` was importing `{ machineTypeRoutes }` as a named export from `machine-type.routes.ts`, which used `export default router;`.
- **Change Description**:
  ```diff
  - import { machineTypeRoutes } from "../modules/machine-type/routes/machine-type.routes";
  + import machineTypeRoutes from "../modules/machine-type/routes/machine-type.routes";
  ```
- **Retest Result**: PASS. Backend boots successfully without throwing `TypeError`.
- **Regression Result**: PASS. All other route mounts remain unaffected.

---

### [MOD-002] Create Synchronized Frontend Environment File
- **Timestamp**: 2026-11-10T10:43:05+05:30
- **File**: [`frontend/.env`](file:///d:/dasa/projects/nfc_erp/frontend/.env)
- **Category**: Configuration
- **Severity**: LOW
- **Reason**: `frontend/.env` did not exist, leading to reliance on in-code default fallbacks.
- **Change Description**: Created `frontend/.env` containing:
  ```env
  VITE_API_URL=http://localhost:5000
  VITE_WS_URL=http://localhost:5000
  ```
- **Retest Result**: PASS. Vite dev server resolves backend API and WebSocket endpoints accurately.
- **Regression Result**: PASS.


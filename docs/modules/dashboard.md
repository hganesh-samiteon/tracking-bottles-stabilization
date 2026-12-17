# Dashboard

## Module Purpose

Role-specific dashboard summaries and read-only observations.

## Data Safety

Dashboard scenarios are inspection-focused unless their assertions explicitly exercise application behavior; no persistent mutations.
<!-- BEGIN GENERATED INVENTORY -->
## Generated Inventory

- Discovered project executions: **12**
- Scenario statuses: **Discovered; runtime verification pending**

### Roles Covered

- Admin
- Branch Manager
- Driver

### Execution

Local interactive command:

```powershell
npm run test:dashboard -- --headed --workers=1
```

Runtime verification after restructuring is pending; discovery does not mean tests passed.

### Static API Path Patterns

- `/api/proxy/auth/me`
- `/api/proxy/reports/dashboard/summary`
- `/api/proxy/reports/dashboard/summary?warehouseIds=6`

These are source references, not runtime network evidence.

### Source Files

- `tests/dashboard/admin-validate-dashboard.authenticated.spec.ts`
- `tests/dashboard/dashboard-inspect.spec.ts`
- `tests/dashboard/dashboard.spec.ts`
- `tests/dashboard/driver-dashboard-scope.spec.ts`
- `tests/diagnostics/dashboard/admin-inspect-dashboard.authenticated.spec.ts`

### Complete Scenario Inventory

| Test ID | Scenario | Objective | Expected Result | Role | Execution Context | Source File | Primary Category | Execution Status | Conditional Skip | Known Defect Reference | Tags |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Not assigned | Admin - Inspect Dashboard | Verify Inspect Dashboard using the explicit actions and assertions in this test. | The read-only observations and explicit readiness/data-safety assertions in this scenario are recorded; inspection alone is not full functional verification. | Admin | Authenticated diagnostic (Admin) | tests/diagnostics/dashboard/admin-inspect-dashboard.authenticated.spec.ts | Diagnostic | Discovered; runtime verification pending | None found | None identified | diagnostic, admin, ui, api |
| Not assigned | Inspect Branch Manager dashboard | Verify Inspect Branch Manager dashboard using the explicit actions and assertions in this test. | The read-only observations and explicit readiness/data-safety assertions in this scenario are recorded; inspection alone is not full functional verification. | Branch Manager | Authenticated (Branch Manager) | tests/dashboard/dashboard-inspect.spec.ts | Smoke | Discovered; runtime verification pending | None found | None identified | functional, regression, smoke, branch-manager, ui |
| Not assigned | Branch Manager dashboard should display correctly | Verify Branch Manager dashboard should display correctly using the explicit actions and assertions in this test. | The UI/API behavior asserted for "Branch Manager dashboard should display correctly" matches the scenario's stated expectation. | Branch Manager | Authenticated (Branch Manager) | tests/dashboard/dashboard.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| Not assigned | Driver dashboard warehouse scope - baseline | Verify Driver dashboard warehouse scope - baseline using the explicit actions and assertions in this test. | The UI/API behavior asserted for "Driver dashboard warehouse scope - baseline" matches the scenario's stated expectation. | Driver | Authenticated (Driver) | tests/dashboard/driver-dashboard-scope.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| DASH-01 | Admin - DASH-01 - Navigation and defaults | Verify DASH-01 - Navigation and defaults using the explicit actions and assertions in this test. | The UI/API behavior asserted for "DASH-01 - Navigation and defaults" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/dashboard/admin-validate-dashboard.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| DASH-02 | Admin - DASH-02 - Order summary API mapping | Verify DASH-02 - Order summary API mapping using the explicit actions and assertions in this test. | The UI/API behavior asserted for "DASH-02 - Order summary API mapping" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/dashboard/admin-validate-dashboard.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| DASH-03 | Admin - DASH-03 - Delivery trend arithmetic and labels | Verify DASH-03 - Delivery trend arithmetic and labels using the explicit actions and assertions in this test. | The UI/API behavior asserted for "DASH-03 - Delivery trend arithmetic and labels" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/dashboard/admin-validate-dashboard.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| DASH-04 | Admin - DASH-04 - Delivery range switching | Verify DASH-04 - Delivery range switching using the explicit actions and assertions in this test. | The UI/API behavior asserted for "DASH-04 - Delivery range switching" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/dashboard/admin-validate-dashboard.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| DASH-05 | Admin - DASH-05 - Asset trend arithmetic and legend | Verify DASH-05 - Asset trend arithmetic and legend using the explicit actions and assertions in this test. | The UI/API behavior asserted for "DASH-05 - Asset trend arithmetic and legend" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/dashboard/admin-validate-dashboard.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| DASH-06 | Admin - DASH-06 - Asset range switching | Verify DASH-06 - Asset range switching using the explicit actions and assertions in this test. | The UI/API behavior asserted for "DASH-06 - Asset range switching" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/dashboard/admin-validate-dashboard.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| DASH-07 | Admin - DASH-07 - Cylinder fill and product breakdown | Verify DASH-07 - Cylinder fill and product breakdown using the explicit actions and assertions in this test. | The UI/API behavior asserted for "DASH-07 - Cylinder fill and product breakdown" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/dashboard/admin-validate-dashboard.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| DASH-08 | Admin - DASH-08 - Branch filtering and restoration | Verify DASH-08 - Branch filtering and restoration using the explicit actions and assertions in this test. | The UI/API behavior asserted for "DASH-08 - Branch filtering and restoration" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/dashboard/admin-validate-dashboard.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
<!-- END GENERATED INVENTORY -->

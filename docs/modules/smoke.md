# Smoke

## Module Purpose

Small application readiness smoke suite.

## Data Safety

Smoke execution is separate from broader functional coverage; do not infer untested workflows.
<!-- BEGIN GENERATED INVENTORY -->
## Generated Inventory

- Discovered project executions: **3**
- Scenario statuses: **Discovered; runtime verification pending**

### Roles Covered

- Driver
- No authentication required

### Execution

Local interactive command:

```powershell
npm run test:smoke -- --headed --workers=1
```

Runtime verification after restructuring is pending; discovery does not mean tests passed.

### Static API Path Patterns

No literal endpoint patterns identified

These are source references, not runtime network evidence.

### Source Files

- `tests/smoke/app-smoke.spec.ts`
- `tests/smoke/driver-session.spec.ts`
- `tests/smoke/env-check.spec.ts`

### Complete Scenario Inventory

| Test ID | Scenario | Objective | Expected Result | Role | Execution Context | Source File | Primary Category | Execution Status | Conditional Skip | Known Defect Reference | Tags |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Not assigned | Tracking Bottles application should load | Verify Tracking Bottles application should load using the explicit actions and assertions in this test. | The UI/API behavior asserted for "Tracking Bottles application should load" matches the scenario's stated expectation. | No authentication required | Unauthenticated | tests/smoke/app-smoke.spec.ts | Smoke | Discovered; runtime verification pending | None found | None identified | None |
| Not assigned | Driver - verify reusable authenticated session | Verify verify reusable authenticated session using the explicit actions and assertions in this test. | The UI/API behavior asserted for "verify reusable authenticated session" matches the scenario's stated expectation. | Driver | Authenticated (Driver) | tests/smoke/driver-session.spec.ts | Smoke | Discovered; runtime verification pending | None found | None identified | None |
| Not assigned | test credentials should be configured | Verify test credentials should be configured using the explicit actions and assertions in this test. | The UI/API behavior asserted for "test credentials should be configured" matches the scenario's stated expectation. | No authentication required | Unauthenticated | tests/smoke/env-check.spec.ts | Smoke | Discovered; runtime verification pending | None found | None identified | None |
<!-- END GENERATED INVENTORY -->

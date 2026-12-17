# Assets - Specifications

## Module Purpose

Asset specification list and validation.

## Data Safety

Read-only verification unless a request is explicitly intercepted; no persistent mutations.
<!-- BEGIN GENERATED INVENTORY -->
## Generated Inventory

- Discovered project executions: **15**
- Scenario statuses: **Discovered; runtime verification pending**

### Roles Covered

- Admin

### Execution

Local interactive command:

```powershell
npx playwright test tests/assets/specifications --headed --workers=1
```

Runtime verification after restructuring is pending; discovery does not mean tests passed.

### Static API Path Patterns

- `/api/proxy/asset-types`
- `/api/proxy/capacities`
- `/api/proxy/manufacturers`
- `/api/proxy/valves`

These are source references, not runtime network evidence.

### Source Files

- `tests/assets/specifications/admin-inspect-asset-specifications.authenticated.spec.ts`
- `tests/assets/specifications/admin-validate-asset-specifications.authenticated.spec.ts`

### Complete Scenario Inventory

| Test ID | Scenario | Objective | Expected Result | Role | Execution Context | Source File | Primary Category | Execution Status | Conditional Skip | Known Defect Reference | Tags |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Not assigned | Admin - Inspect Asset Specifications management | Verify Inspect Asset Specifications management using the explicit actions and assertions in this test. | The read-only observations and explicit readiness/data-safety assertions in this scenario are recorded; inspection alone is not full functional verification. | Admin | Authenticated (Admin) | tests/assets/specifications/admin-inspect-asset-specifications.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| AS-01 | Admin - AS-01 - Screen and tabs (parameterized case) | Verify AS-01 - Screen and tabs using the explicit actions and assertions in this test. | The UI/API behavior asserted for "AS-01 - Screen and tabs" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/assets/specifications/admin-validate-asset-specifications.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| AS-02 | Admin - AS-02 - Manufacturer API and table (parameterized case) | Verify AS-02 - Manufacturer API and table using the explicit actions and assertions in this test. | The UI/API behavior asserted for "AS-02 - Manufacturer API and table" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/assets/specifications/admin-validate-asset-specifications.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| AS-03 | Admin - AS-03 - Manufacturer search and reset (parameterized case) | Verify AS-03 - Manufacturer search and reset using the explicit actions and assertions in this test. | The UI/API behavior asserted for "AS-03 - Manufacturer search and reset" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/assets/specifications/admin-validate-asset-specifications.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| AS-04 | Admin - AS-04 - Manufacturer create and cancel (parameterized case) | Verify AS-04 - Manufacturer create and cancel using the explicit actions and assertions in this test. | The UI/API behavior asserted for "AS-04 - Manufacturer create and cancel" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/assets/specifications/admin-validate-asset-specifications.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| AS-05 | Admin - AS-05 - Manufacturer mandatory name (parameterized case) | Verify AS-05 - Manufacturer mandatory name using the explicit actions and assertions in this test. | The UI/API behavior asserted for "AS-05 - Manufacturer mandatory name" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/assets/specifications/admin-validate-asset-specifications.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| AS-06 | Admin - AS-06 - Manufacturer creation payload (parameterized case) | Verify AS-06 - Manufacturer creation payload using the explicit actions and assertions in this test. | The captured request payload matches the asserted contract; the intercepted request is not a persistent application change. | Admin | Authenticated (Admin) | tests/assets/specifications/admin-validate-asset-specifications.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| AS-07 | Admin - AS-07 - Manufacturer edit and update (parameterized case) | Verify AS-07 - Manufacturer edit and update using the explicit actions and assertions in this test. | The UI/API behavior asserted for "AS-07 - Manufacturer edit and update" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/assets/specifications/admin-validate-asset-specifications.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| AS-08 | Admin - AS-08 - Capacity API and table (parameterized case) | Verify AS-08 - Capacity API and table using the explicit actions and assertions in this test. | The UI/API behavior asserted for "AS-08 - Capacity API and table" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/assets/specifications/admin-validate-asset-specifications.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| AS-09 | Admin - AS-09 - Capacity mandatory fields (parameterized case) | Verify AS-09 - Capacity mandatory fields using the explicit actions and assertions in this test. | The UI/API behavior asserted for "AS-09 - Capacity mandatory fields" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/assets/specifications/admin-validate-asset-specifications.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| AS-10 | Admin - AS-10 - Capacity creation payload (parameterized case) | Verify AS-10 - Capacity creation payload using the explicit actions and assertions in this test. | The captured request payload matches the asserted contract; the intercepted request is not a persistent application change. | Admin | Authenticated (Admin) | tests/assets/specifications/admin-validate-asset-specifications.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| AS-11 | Admin - AS-11 - Capacity edit and update (parameterized case) | Verify AS-11 - Capacity edit and update using the explicit actions and assertions in this test. | The UI/API behavior asserted for "AS-11 - Capacity edit and update" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/assets/specifications/admin-validate-asset-specifications.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| AS-12 | Admin - AS-12 - Valve API and table (parameterized case) | Verify AS-12 - Valve API and table using the explicit actions and assertions in this test. | The UI/API behavior asserted for "AS-12 - Valve API and table" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/assets/specifications/admin-validate-asset-specifications.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| AS-13 | Admin - AS-13 - Valve mandatory fields and creation payload (parameterized case) | Verify AS-13 - Valve mandatory fields and creation payload using the explicit actions and assertions in this test. | The captured request payload matches the asserted contract; the intercepted request is not a persistent application change. | Admin | Authenticated (Admin) | tests/assets/specifications/admin-validate-asset-specifications.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| AS-14 | Admin - AS-14 - Valve edit and update (parameterized case) | Verify AS-14 - Valve edit and update using the explicit actions and assertions in this test. | The UI/API behavior asserted for "AS-14 - Valve edit and update" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/assets/specifications/admin-validate-asset-specifications.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
<!-- END GENERATED INVENTORY -->

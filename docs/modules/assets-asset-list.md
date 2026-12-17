# Assets - Asset List

## Module Purpose

Asset records, search, filters, pagination, export, details and edit flows.

## Data Safety

The tests use network interception and mutation guards; intercepted updates are assertions, not persisted changes.
<!-- BEGIN GENERATED INVENTORY -->
## Generated Inventory

- Discovered project executions: **7**
- Scenario statuses: **Discovered; runtime verification pending**

### Roles Covered

- Admin
- Branch Manager
- Driver

### Execution

Local interactive command:

```powershell
npx playwright test tests/assets/asset-list --headed --workers=1
```

Runtime verification after restructuring is pending; discovery does not mean tests passed.

### Static API Path Patterns

- `/api/proxy/`
- `/api/proxy/assets`

These are source references, not runtime network evidence.

### Source Files

- `tests/assets/asset-list/admin-inspect-assets-ui-and-api.spec.ts`
- `tests/assets/asset-list/admin-verify-asset-pagination-and-inspect-filters.spec.ts`
- `tests/assets/asset-list/admin-verify-asset-search-functionality.spec.ts`
- `tests/assets/asset-list/admin-verify-asset-status-filter.spec.ts`
- `tests/assets/asset-list/rolecase-role-verify-assets-rbac-permissions.spec.ts`

### Complete Scenario Inventory

| Test ID | Scenario | Objective | Expected Result | Role | Execution Context | Source File | Primary Category | Execution Status | Conditional Skip | Known Defect Reference | Tags |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Not assigned | Admin - inspect Assets UI and API | Verify inspect Assets UI and API using the explicit actions and assertions in this test. | The read-only observations and explicit readiness/data-safety assertions in this scenario are recorded; inspection alone is not full functional verification. | Admin | Authenticated (Admin) | tests/assets/asset-list/admin-inspect-assets-ui-and-api.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| Not assigned | Admin - verify Asset pagination and inspect filters | Verify verify Asset pagination and inspect filters using the explicit actions and assertions in this test. | The read-only observations and explicit readiness/data-safety assertions in this scenario are recorded; inspection alone is not full functional verification. | Admin | Authenticated (Admin) | tests/assets/asset-list/admin-verify-asset-pagination-and-inspect-filters.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| Not assigned | Admin - verify Asset search functionality | Verify verify Asset search functionality using the explicit actions and assertions in this test. | The UI/API behavior asserted for "verify Asset search functionality" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/assets/asset-list/admin-verify-asset-search-functionality.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| Not assigned | Admin - verify Asset Status filter | Verify verify Asset Status filter using the explicit actions and assertions in this test. | The UI/API behavior asserted for "verify Asset Status filter" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/assets/asset-list/admin-verify-asset-status-filter.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| Not assigned | Admin - verify Assets RBAC permissions (parameterized case) | Exercise each generated case using its scenario data while preserving the original ID, role, inputs, and assertions. | Each generated case satisfies the assertions for its declared scenario data; an intercepted request does not imply persistence. | Admin | Authenticated (Admin) | tests/assets/asset-list/rolecase-role-verify-assets-rbac-permissions.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| Not assigned | Branch Manager - verify Assets RBAC permissions (parameterized case) | Exercise each generated case using its scenario data while preserving the original ID, role, inputs, and assertions. | Each generated case satisfies the assertions for its declared scenario data; an intercepted request does not imply persistence. | Branch Manager | Authenticated (Branch Manager) | tests/assets/asset-list/rolecase-role-verify-assets-rbac-permissions.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| Not assigned | Driver - verify Assets RBAC permissions (parameterized case) | Exercise each generated case using its scenario data while preserving the original ID, role, inputs, and assertions. | Each generated case satisfies the assertions for its declared scenario data; an intercepted request does not imply persistence. | Driver | Authenticated (Driver) | tests/assets/asset-list/rolecase-role-verify-assets-rbac-permissions.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
<!-- END GENERATED INVENTORY -->

# Users

## Module Purpose

User list, details, search, create and edit workflows.

## Data Safety

Do not create or modify persistent users; intercepted requests are not successful persisted changes.
<!-- BEGIN GENERATED INVENTORY -->
## Generated Inventory

- Discovered project executions: **21**
- Scenario statuses: **Discovered; runtime verification pending**

### Roles Covered

- Admin

### Execution

Local interactive command:

```powershell
npx playwright test tests/users --headed --workers=1
```

Runtime verification after restructuring is pending; discovery does not mean tests passed.

### Static API Path Patterns

No literal endpoint patterns identified

These are source references, not runtime network evidence.

### Source Files

- `tests/users/admin-inspect-users.authenticated.spec.ts`
- `tests/users/admin-validate-user-creation.authenticated.spec.ts`
- `tests/users/admin-validate-user-details.authenticated.spec.ts`
- `tests/users/admin-validate-user-edit.authenticated.spec.ts`
- `tests/users/admin-validate-user-list-overview.authenticated.spec.ts`
- `tests/users/admin-validate-user-list-pagination.authenticated.spec.ts`
- `tests/users/admin-validate-user-list-search-and-filters.authenticated.spec.ts`

### Complete Scenario Inventory

| Test ID | Scenario | Objective | Expected Result | Role | Execution Context | Source File | Primary Category | Execution Status | Conditional Skip | Known Defect Reference | Tags |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Not assigned | Admin - Inspect Users module | Verify Inspect Users module using the explicit actions and assertions in this test. | The read-only observations and explicit readiness/data-safety assertions in this scenario are recorded; inspection alone is not full functional verification. | Admin | Authenticated (Admin) | tests/users/admin-inspect-users.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| USR-13 | Admin - USR-13 - Add User defaults | Verify USR-13 - Add User defaults using the explicit actions and assertions in this test. | The UI/API behavior asserted for "USR-13 - Add User defaults" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/users/admin-validate-user-creation.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| USR-14 | Admin - USR-14 - Mandatory field validation | Verify USR-14 - Mandatory field validation using the explicit actions and assertions in this test. | The UI/API behavior asserted for "USR-14 - Mandatory field validation" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/users/admin-validate-user-creation.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| USR-15 | Admin - USR-15 - Invalid email validation | Verify USR-15 - Invalid email validation using the explicit actions and assertions in this test. | The stated validation, access, or boundary behavior matches the assertions; write-sensitive requests remain protected. | Admin | Authenticated (Admin) | tests/users/admin-validate-user-creation.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| USR-16 | Admin - USR-16 - Role and status selection | Verify USR-16 - Role and status selection using the explicit actions and assertions in this test. | The UI/API behavior asserted for "USR-16 - Role and status selection" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/users/admin-validate-user-creation.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| USR-17 | Admin - USR-17 - Warehouse selection and cancellation | Verify USR-17 - Warehouse selection and cancellation using the explicit actions and assertions in this test. | The UI/API behavior asserted for "USR-17 - Warehouse selection and cancellation" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/users/admin-validate-user-creation.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| USR-18 | Admin - USR-18 - Creation payload blocked | Verify USR-18 - Creation payload blocked using the explicit actions and assertions in this test. | The captured request payload matches the asserted contract; the intercepted request is not a persistent application change. | Admin | Authenticated (Admin) | tests/users/admin-validate-user-creation.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| USR-12 | Admin - USR-12 - User details and API mapping | Verify USR-12 - User details and API mapping using the explicit actions and assertions in this test. | The UI/API behavior asserted for "USR-12 - User details and API mapping" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/users/admin-validate-user-details.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| USR-19 | Admin - USR-19 - Edit User update payload blocked | Verify USR-19 - Edit User update payload blocked using the explicit actions and assertions in this test. | The captured request payload matches the asserted contract; the intercepted request is not a persistent application change. | Admin | Authenticated (Admin) | tests/users/admin-validate-user-edit.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| USR-20 | Admin - USR-20 - Edit cancellation restores original user | Verify USR-20 - Edit cancellation restores original user using the explicit actions and assertions in this test. | The UI/API behavior asserted for "USR-20 - Edit cancellation restores original user" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/users/admin-validate-user-edit.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| USR-01 | Admin - USR-01 - Users navigation | Verify USR-01 - Users navigation using the explicit actions and assertions in this test. | The UI/API behavior asserted for "USR-01 - Users navigation" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/users/admin-validate-user-list-overview.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| USR-02 | Admin - USR-02 - Listing headers and controls | Verify USR-02 - Listing headers and controls using the explicit actions and assertions in this test. | The UI/API behavior asserted for "USR-02 - Listing headers and controls" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/users/admin-validate-user-list-overview.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| USR-03 | Admin - USR-03 - List API and UI consistency | Verify USR-03 - List API and UI consistency using the explicit actions and assertions in this test. | The UI/API behavior asserted for "USR-03 - List API and UI consistency" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/users/admin-validate-user-list-overview.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| USR-04 | Admin - USR-04 - Summary counts | Verify USR-04 - Summary counts using the explicit actions and assertions in this test. | The UI/API behavior asserted for "USR-04 - Summary counts" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/users/admin-validate-user-list-overview.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| USR-11 | Admin - USR-11 - Pagination options and boundaries | Verify USR-11 - Pagination options and boundaries using the explicit actions and assertions in this test. | The UI/API behavior asserted for "USR-11 - Pagination options and boundaries" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/users/admin-validate-user-list-pagination.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| USR-05 | Admin - USR-05 - Name search | Verify USR-05 - Name search using the explicit actions and assertions in this test. | The UI/API behavior asserted for "USR-05 - Name search" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/users/admin-validate-user-list-search-and-filters.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| USR-06 | Admin - USR-06 - Email search | Verify USR-06 - Email search using the explicit actions and assertions in this test. | The UI/API behavior asserted for "USR-06 - Email search" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/users/admin-validate-user-list-search-and-filters.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| USR-07 | Admin - USR-07 - Role filter | Verify USR-07 - Role filter using the explicit actions and assertions in this test. | The UI/API behavior asserted for "USR-07 - Role filter" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/users/admin-validate-user-list-search-and-filters.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| USR-08 | Admin - USR-08 - Warehouse filter | Verify USR-08 - Warehouse filter using the explicit actions and assertions in this test. | The UI/API behavior asserted for "USR-08 - Warehouse filter" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/users/admin-validate-user-list-search-and-filters.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| USR-09 | Admin - USR-09 - Status filters | Verify USR-09 - Status filters using the explicit actions and assertions in this test. | The UI/API behavior asserted for "USR-09 - Status filters" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/users/admin-validate-user-list-search-and-filters.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| USR-10 | Admin - USR-10 - Invalid search and reset | Verify USR-10 - Invalid search and reset using the explicit actions and assertions in this test. | The stated validation, access, or boundary behavior matches the assertions; write-sensitive requests remain protected. | Admin | Authenticated (Admin) | tests/users/admin-validate-user-list-search-and-filters.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
<!-- END GENERATED INVENTORY -->

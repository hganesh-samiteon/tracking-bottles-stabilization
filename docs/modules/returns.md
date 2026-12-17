# Returns

## Module Purpose

Return workflows and related list/search behavior.

## Data Safety

Preserve read-only/mutation-interception controls; no persistent returns are intended.
<!-- BEGIN GENERATED INVENTORY -->
## Generated Inventory

- Discovered project executions: **26**
- Scenario statuses: **Discovered; runtime verification pending**

### Roles Covered

- Admin

### Execution

Local interactive command:

```powershell
npx playwright test tests/returns --headed --workers=1
```

Runtime verification after restructuring is pending; discovery does not mean tests passed.

### Static API Path Patterns

- `/api/proxy/truck-loads/returns`

These are source references, not runtime network evidence.

### Source Files

- `tests/returns/admin-inspect-return-details.authenticated.spec.ts`
- `tests/returns/admin-inspect-returns.authenticated.spec.ts`
- `tests/returns/admin-validate-return-details.authenticated.spec.ts`
- `tests/returns/admin-validate-return-list.authenticated.spec.ts`

### Complete Scenario Inventory

| Test ID | Scenario | Objective | Expected Result | Role | Execution Context | Source File | Primary Category | Execution Status | Conditional Skip | Known Defect Reference | Tags |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Not assigned | Admin - Inspect Return Details | Verify Inspect Return Details using the explicit actions and assertions in this test. | The read-only observations and explicit readiness/data-safety assertions in this scenario are recorded; inspection alone is not full functional verification. | Admin | Authenticated (Admin) | tests/returns/admin-inspect-return-details.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| Not assigned | Admin - Inspect Returns module | Verify Inspect Returns module using the explicit actions and assertions in this test. | The read-only observations and explicit readiness/data-safety assertions in this scenario are recorded; inspection alone is not full functional verification. | Admin | Authenticated (Admin) | tests/returns/admin-inspect-returns.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| RET-11 | Admin - RET-11 - Return Details navigation | Verify RET-11 - Return Details navigation using the explicit actions and assertions in this test. | The UI/API behavior asserted for "RET-11 - Return Details navigation" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/returns/admin-validate-return-details.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| RET-12 | Admin - RET-12 - List and detail API consistency | Verify RET-12 - List and detail API consistency using the explicit actions and assertions in this test. | The UI/API behavior asserted for "RET-12 - List and detail API consistency" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/returns/admin-validate-return-details.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| RET-13 | Admin - RET-13 - Return type and filled status | Verify RET-13 - Return type and filled status using the explicit actions and assertions in this test. | The UI/API behavior asserted for "RET-13 - Return type and filled status" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/returns/admin-validate-return-details.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| RET-14 | Admin - RET-14 - Customer and partner information | Verify RET-14 - Customer and partner information using the explicit actions and assertions in this test. | The UI/API behavior asserted for "RET-14 - Customer and partner information" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/returns/admin-validate-return-details.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| RET-15 | Admin - RET-15 - Branch and truck information | Verify RET-15 - Branch and truck information using the explicit actions and assertions in this test. | The UI/API behavior asserted for "RET-15 - Branch and truck information" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/returns/admin-validate-return-details.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| RET-16 | Admin - RET-16 - Confirmation date and user | Verify RET-16 - Confirmation date and user using the explicit actions and assertions in this test. | The UI/API behavior asserted for "RET-16 - Confirmation date and user" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/returns/admin-validate-return-details.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| RET-17 | Admin - RET-17 - Accepted-by and notes | Verify RET-17 - Accepted-by and notes using the explicit actions and assertions in this test. | The UI/API behavior asserted for "RET-17 - Accepted-by and notes" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/returns/admin-validate-return-details.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| RET-18 | Admin - RET-18 - Bottle and pallet counts | Verify RET-18 - Bottle and pallet counts using the explicit actions and assertions in this test. | The UI/API behavior asserted for "RET-18 - Bottle and pallet counts" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/returns/admin-validate-return-details.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| RET-19 | Admin - RET-19 - Returned asset table headers | Verify RET-19 - Returned asset table headers using the explicit actions and assertions in this test. | The UI/API behavior asserted for "RET-19 - Returned asset table headers" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/returns/admin-validate-return-details.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| RET-20 | Admin - RET-20 - Returned asset API and UI consistency | Verify RET-20 - Returned asset API and UI consistency using the explicit actions and assertions in this test. | The UI/API behavior asserted for "RET-20 - Returned asset API and UI consistency" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/returns/admin-validate-return-details.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| RET-21 | Admin - RET-21 - Signature URL and image loading | Verify RET-21 - Signature URL and image loading using the explicit actions and assertions in this test. | The UI/API behavior asserted for "RET-21 - Signature URL and image loading" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/returns/admin-validate-return-details.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| RET-22 | Admin - RET-22 - Return photo URL and image loading | Verify RET-22 - Return photo URL and image loading using the explicit actions and assertions in this test. | The UI/API behavior asserted for "RET-22 - Return photo URL and image loading" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/returns/admin-validate-return-details.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| RET-23 | Admin - RET-23 - Associated order and read-only controls | Verify RET-23 - Associated order and read-only controls using the explicit actions and assertions in this test. | The UI/API behavior asserted for "RET-23 - Associated order and read-only controls" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/returns/admin-validate-return-details.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| RET-24 | Admin - RET-24 - Back navigation and list restoration | Verify RET-24 - Back navigation and list restoration using the explicit actions and assertions in this test. | The UI/API behavior asserted for "RET-24 - Back navigation and list restoration" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/returns/admin-validate-return-details.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| RET-01 | Admin - RET-01 - Return List navigation | Verify RET-01 - Return List navigation using the explicit actions and assertions in this test. | The UI/API behavior asserted for "RET-01 - Return List navigation" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/returns/admin-validate-return-list.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| RET-02 | Admin - RET-02 - Table headers and controls | Verify RET-02 - Table headers and controls using the explicit actions and assertions in this test. | The UI/API behavior asserted for "RET-02 - Table headers and controls" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/returns/admin-validate-return-list.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| RET-03 | Admin - RET-03 - Result count and record integrity | Verify RET-03 - Result count and record integrity using the explicit actions and assertions in this test. | The UI/API behavior asserted for "RET-03 - Result count and record integrity" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/returns/admin-validate-return-list.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| RET-04 | Admin - RET-04 - Customer search | Verify RET-04 - Customer search using the explicit actions and assertions in this test. | The UI/API behavior asserted for "RET-04 - Customer search" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/returns/admin-validate-return-list.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| RET-05 | Admin - RET-05 - Truck search | Verify RET-05 - Truck search using the explicit actions and assertions in this test. | The UI/API behavior asserted for "RET-05 - Truck search" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/returns/admin-validate-return-list.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| RET-06 | Admin - RET-06 - Invalid search | Verify RET-06 - Invalid search using the explicit actions and assertions in this test. | The stated validation, access, or boundary behavior matches the assertions; write-sensitive requests remain protected. | Admin | Authenticated (Admin) | tests/returns/admin-validate-return-list.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | RET-BUG-001 | None |
| RET-07 | Admin - RET-07 - Search reset | Verify RET-07 - Search reset using the explicit actions and assertions in this test. | The UI/API behavior asserted for "RET-07 - Search reset" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/returns/admin-validate-return-list.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| RET-08 | Admin - RET-08 - Matching branch filter | Verify RET-08 - Matching branch filter using the explicit actions and assertions in this test. | The UI/API behavior asserted for "RET-08 - Matching branch filter" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/returns/admin-validate-return-list.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| RET-09 | Admin - RET-09 - Alternative branch and reset | Verify RET-09 - Alternative branch and reset using the explicit actions and assertions in this test. | The UI/API behavior asserted for "RET-09 - Alternative branch and reset" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/returns/admin-validate-return-list.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| RET-10 | Admin - RET-10 - Pagination boundaries | Verify RET-10 - Pagination boundaries using the explicit actions and assertions in this test. | The UI/API behavior asserted for "RET-10 - Pagination boundaries" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/returns/admin-validate-return-list.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
<!-- END GENERATED INVENTORY -->

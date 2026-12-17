# Warehouses

## Module Purpose

Warehouse list, details and address validation.

## Data Safety

Do not trigger warehouse synchronization; preserve request mutation protection.
<!-- BEGIN GENERATED INVENTORY -->
## Generated Inventory

- Discovered project executions: **17**
- Scenario statuses: **Discovered; runtime verification pending**

### Roles Covered

- Admin

### Execution

Local interactive command:

```powershell
npx playwright test tests/warehouses --headed --workers=1
```

Runtime verification after restructuring is pending; discovery does not mean tests passed.

### Static API Path Patterns

No literal endpoint patterns identified

These are source references, not runtime network evidence.

### Source Files

- `tests/warehouses/admin-inspect-warehouses.authenticated.spec.ts`
- `tests/warehouses/admin-validate-warehouse-details.authenticated.spec.ts`
- `tests/warehouses/admin-validate-warehouse-list.authenticated.spec.ts`

### Complete Scenario Inventory

| Test ID | Scenario | Objective | Expected Result | Role | Execution Context | Source File | Primary Category | Execution Status | Conditional Skip | Known Defect Reference | Tags |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Not assigned | Admin - Inspect Warehouses module | Verify Inspect Warehouses module using the explicit actions and assertions in this test. | The read-only observations and explicit readiness/data-safety assertions in this scenario are recorded; inspection alone is not full functional verification. | Admin | Authenticated (Admin) | tests/warehouses/admin-inspect-warehouses.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| WH-11 | Admin - WH-11 - Details navigation and API consistency | Verify WH-11 - Details navigation and API consistency using the explicit actions and assertions in this test. | The UI/API behavior asserted for "WH-11 - Details navigation and API consistency" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/warehouses/admin-validate-warehouse-details.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| WH-12 | Admin - WH-12 - Warehouse identity and contact mapping | Verify WH-12 - Warehouse identity and contact mapping using the explicit actions and assertions in this test. | The UI/API behavior asserted for "WH-12 - Warehouse identity and contact mapping" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/warehouses/admin-validate-warehouse-details.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| WH-13 | Admin - WH-13 - Standard address formatting | Verify WH-13 - Standard address formatting using the explicit actions and assertions in this test. | The UI/API behavior asserted for "WH-13 - Standard address formatting" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/warehouses/admin-validate-warehouse-details.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| WH-14 | Admin - WH-14 - Secondary street address formatting | Verify WH-14 - Secondary street address formatting using the explicit actions and assertions in this test. | The UI/API behavior asserted for "WH-14 - Secondary street address formatting" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/warehouses/admin-validate-warehouse-details.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| WH-15 | Admin - WH-15 - Read-only list and detail controls | Verify WH-15 - Read-only list and detail controls using the explicit actions and assertions in this test. | The UI/API behavior asserted for "WH-15 - Read-only list and detail controls" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/warehouses/admin-validate-warehouse-details.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| WH-16 | Admin - WH-16 - Back navigation and list restoration | Verify WH-16 - Back navigation and list restoration using the explicit actions and assertions in this test. | The UI/API behavior asserted for "WH-16 - Back navigation and list restoration" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/warehouses/admin-validate-warehouse-details.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| WH-01 | Admin - WH-01 - Warehouses navigation | Verify WH-01 - Warehouses navigation using the explicit actions and assertions in this test. | The UI/API behavior asserted for "WH-01 - Warehouses navigation" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/warehouses/admin-validate-warehouse-list.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| WH-02 | Admin - WH-02 - Listing headers and controls | Verify WH-02 - Listing headers and controls using the explicit actions and assertions in this test. | The UI/API behavior asserted for "WH-02 - Listing headers and controls" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/warehouses/admin-validate-warehouse-list.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| WH-03 | Admin - WH-03 - Warehouse list API contract and UI mapping | Verify WH-03 - Warehouse list API contract and UI mapping using the explicit actions and assertions in this test. | The UI/API behavior asserted for "WH-03 - Warehouse list API contract and UI mapping" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/warehouses/admin-validate-warehouse-list.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| WH-04 | Admin - WH-04 - Count and last synced date | Verify WH-04 - Count and last synced date using the explicit actions and assertions in this test. | The UI/API behavior asserted for "WH-04 - Count and last synced date" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/warehouses/admin-validate-warehouse-list.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| WH-05 | Admin - WH-05 - Name search | Verify WH-05 - Name search using the explicit actions and assertions in this test. | The UI/API behavior asserted for "WH-05 - Name search" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/warehouses/admin-validate-warehouse-list.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| WH-06 | Admin - WH-06 - Code search | Verify WH-06 - Code search using the explicit actions and assertions in this test. | The UI/API behavior asserted for "WH-06 - Code search" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/warehouses/admin-validate-warehouse-list.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| WH-07 | Admin - WH-07 - Invalid search and empty result | Verify WH-07 - Invalid search and empty result using the explicit actions and assertions in this test. | The stated validation, access, or boundary behavior matches the assertions; write-sensitive requests remain protected. | Admin | Authenticated (Admin) | tests/warehouses/admin-validate-warehouse-list.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| WH-08 | Admin - WH-08 - Search reset | Verify WH-08 - Search reset using the explicit actions and assertions in this test. | The UI/API behavior asserted for "WH-08 - Search reset" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/warehouses/admin-validate-warehouse-list.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| WH-09 | Admin - WH-09 - Single-page pagination boundaries | Verify WH-09 - Single-page pagination boundaries using the explicit actions and assertions in this test. | The UI/API behavior asserted for "WH-09 - Single-page pagination boundaries" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/warehouses/admin-validate-warehouse-list.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| WH-10 | Admin - WH-10 - Page size options and changes | Verify WH-10 - Page size options and changes using the explicit actions and assertions in this test. | The UI/API behavior asserted for "WH-10 - Page size options and changes" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/warehouses/admin-validate-warehouse-list.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
<!-- END GENERATED INVENTORY -->

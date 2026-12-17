# Products

## Module Purpose

Product list and product behavior.

## Data Safety

Do not infer write permissions from navigation; preserve request protection.
<!-- BEGIN GENERATED INVENTORY -->
## Generated Inventory

- Discovered project executions: **19**
- Scenario statuses: **Discovered; runtime verification pending**

### Roles Covered

- Admin

### Execution

Local interactive command:

```powershell
npx playwright test tests/products --headed --workers=1
```

Runtime verification after restructuring is pending; discovery does not mean tests passed.

### Static API Path Patterns

- `/api/proxy/products`

These are source references, not runtime network evidence.

### Source Files

- `tests/products/admin-inspect-products.authenticated.spec.ts`
- `tests/products/admin-validate-products.authenticated.spec.ts`

### Complete Scenario Inventory

| Test ID | Scenario | Objective | Expected Result | Role | Execution Context | Source File | Primary Category | Execution Status | Conditional Skip | Known Defect Reference | Tags |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Not assigned | Admin - Inspect Products module | Verify Inspect Products module using the explicit actions and assertions in this test. | The read-only observations and explicit readiness/data-safety assertions in this scenario are recorded; inspection alone is not full functional verification. | Admin | Authenticated (Admin) | tests/products/admin-inspect-products.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| PRD-01 | Admin - PRD-01 - Product List navigation | Verify PRD-01 - Product List navigation using the explicit actions and assertions in this test. | The UI/API behavior asserted for "PRD-01 - Product List navigation" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/products/admin-validate-products.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| PRD-02 | Admin - PRD-02 - Table headers and controls | Verify PRD-02 - Table headers and controls using the explicit actions and assertions in this test. | The UI/API behavior asserted for "PRD-02 - Table headers and controls" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/products/admin-validate-products.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| PRD-03 | Admin - PRD-03 - API and UI row consistency | Verify PRD-03 - API and UI row consistency using the explicit actions and assertions in this test. | The UI/API behavior asserted for "PRD-03 - API and UI row consistency" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/products/admin-validate-products.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| PRD-04 | Admin - PRD-04 - Result count and pagination metadata | Verify PRD-04 - Result count and pagination metadata using the explicit actions and assertions in this test. | The UI/API behavior asserted for "PRD-04 - Result count and pagination metadata" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/products/admin-validate-products.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| PRD-05 | Admin - PRD-05 - Product name search | Verify PRD-05 - Product name search using the explicit actions and assertions in this test. | The UI/API behavior asserted for "PRD-05 - Product name search" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/products/admin-validate-products.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| PRD-06 | Admin - PRD-06 - SKU search | Verify PRD-06 - SKU search using the explicit actions and assertions in this test. | The UI/API behavior asserted for "PRD-06 - SKU search" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/products/admin-validate-products.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| PRD-07 | Admin - PRD-07 - Invalid search and result count | Verify PRD-07 - Invalid search and result count using the explicit actions and assertions in this test. | The stated validation, access, or boundary behavior matches the assertions; write-sensitive requests remain protected. | Admin | Authenticated (Admin) | tests/products/admin-validate-products.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| PRD-08 | Admin - PRD-08 - Search reset | Verify PRD-08 - Search reset using the explicit actions and assertions in this test. | The UI/API behavior asserted for "PRD-08 - Search reset" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/products/admin-validate-products.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| PRD-09 | Admin - PRD-09 - Category search | Verify PRD-09 - Category search using the explicit actions and assertions in this test. | The UI/API behavior asserted for "PRD-09 - Category search" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/products/admin-validate-products.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| PRD-10 | Admin - PRD-10 - Pagination boundaries | Verify PRD-10 - Pagination boundaries using the explicit actions and assertions in this test. | The UI/API behavior asserted for "PRD-10 - Pagination boundaries" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/products/admin-validate-products.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| PRD-11 | Admin - PRD-11 - Page size options | Verify PRD-11 - Page size options using the explicit actions and assertions in this test. | The UI/API behavior asserted for "PRD-11 - Page size options" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/products/admin-validate-products.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| PRD-12 | Admin - PRD-12 - Page size changes and reset | Verify PRD-12 - Page size changes and reset using the explicit actions and assertions in this test. | The UI/API behavior asserted for "PRD-12 - Page size changes and reset" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/products/admin-validate-products.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| PRD-13 | Admin - PRD-13 - Last synchronization date | Verify PRD-13 - Last synchronization date using the explicit actions and assertions in this test. | The UI/API behavior asserted for "PRD-13 - Last synchronization date" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/products/admin-validate-products.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| PRD-14 | Admin - PRD-14 - Product identity and mapping API | Verify PRD-14 - Product identity and mapping API using the explicit actions and assertions in this test. | The UI/API behavior asserted for "PRD-14 - Product identity and mapping API" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/products/admin-validate-products.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| PRD-15 | Admin - PRD-15 - Pricing and inventory API numeric fields | Verify PRD-15 - Pricing and inventory API numeric fields using the explicit actions and assertions in this test. | The UI/API behavior asserted for "PRD-15 - Pricing and inventory API numeric fields" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/products/admin-validate-products.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| PRD-16 | Admin - PRD-16 - Inventory summary API consistency | Verify PRD-16 - Inventory summary API consistency using the explicit actions and assertions in this test. | The UI/API behavior asserted for "PRD-16 - Inventory summary API consistency" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/products/admin-validate-products.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| PRD-17 | Admin - PRD-17 - Sync availability and read-only listing | Verify PRD-17 - Sync availability and read-only listing using the explicit actions and assertions in this test. | The UI/API behavior asserted for "PRD-17 - Sync availability and read-only listing" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/products/admin-validate-products.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| PRD-18 | Admin - PRD-18 - Product catalog navigation restoration | Verify PRD-18 - Product catalog navigation restoration using the explicit actions and assertions in this test. | The UI/API behavior asserted for "PRD-18 - Product catalog navigation restoration" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/products/admin-validate-products.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
<!-- END GENERATED INVENTORY -->

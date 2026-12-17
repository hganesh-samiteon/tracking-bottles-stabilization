# Customers

## Module Purpose

Customer list and customer workflows.

## Data Safety

Preserve network mutation protection and avoid persistent customer changes.
<!-- BEGIN GENERATED INVENTORY -->
## Generated Inventory

- Discovered project executions: **19**
- Scenario statuses: **Discovered; runtime verification pending**

### Roles Covered

- Admin

### Execution

Local interactive command:

```powershell
npx playwright test tests/customers --headed --workers=1
```

Runtime verification after restructuring is pending; discovery does not mean tests passed.

### Static API Path Patterns

- `/api/proxy/customers`

These are source references, not runtime network evidence.

### Source Files

- `tests/customers/admin-inspect-customers.authenticated.spec.ts`
- `tests/customers/admin-validate-customer-details.authenticated.spec.ts`
- `tests/customers/admin-validate-customer-list.authenticated.spec.ts`

### Complete Scenario Inventory

| Test ID | Scenario | Objective | Expected Result | Role | Execution Context | Source File | Primary Category | Execution Status | Conditional Skip | Known Defect Reference | Tags |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Not assigned | Admin - Inspect Customers module | Verify Inspect Customers module using the explicit actions and assertions in this test. | The read-only observations and explicit readiness/data-safety assertions in this scenario are recorded; inspection alone is not full functional verification. | Admin | Authenticated (Admin) | tests/customers/admin-inspect-customers.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| CUS-11 | Admin - CUS-11 - Customer Details navigation | Verify CUS-11 - Customer Details navigation using the explicit actions and assertions in this test. | The UI/API behavior asserted for "CUS-11 - Customer Details navigation" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/customers/admin-validate-customer-details.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| CUS-12 | Admin - CUS-12 - Individual identity and API consistency | Verify CUS-12 - Individual identity and API consistency using the explicit actions and assertions in this test. | The UI/API behavior asserted for "CUS-12 - Individual identity and API consistency" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/customers/admin-validate-customer-details.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| CUS-13 | Admin - CUS-13 - Company identity and API consistency | Verify CUS-13 - Company identity and API consistency using the explicit actions and assertions in this test. | The UI/API behavior asserted for "CUS-13 - Company identity and API consistency" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/customers/admin-validate-customer-details.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| CUS-14 | Admin - CUS-14 - Contact information and missing values | Verify CUS-14 - Contact information and missing values using the explicit actions and assertions in this test. | The stated validation, access, or boundary behavior matches the assertions; write-sensitive requests remain protected. | Admin | Authenticated (Admin) | tests/customers/admin-validate-customer-details.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| CUS-15 | Admin - CUS-15 - Primary address consistency | Verify CUS-15 - Primary address consistency using the explicit actions and assertions in this test. | The UI/API behavior asserted for "CUS-15 - Primary address consistency" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/customers/admin-validate-customer-details.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| CUS-16 | Admin - CUS-16 - Child address and location consistency | Verify CUS-16 - Child address and location consistency using the explicit actions and assertions in this test. | The UI/API behavior asserted for "CUS-16 - Child address and location consistency" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/customers/admin-validate-customer-details.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| CUS-17 | Admin - CUS-17 - Read-only controls | Verify CUS-17 - Read-only controls using the explicit actions and assertions in this test. | The UI/API behavior asserted for "CUS-17 - Read-only controls" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/customers/admin-validate-customer-details.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| CUS-18 | Admin - CUS-18 - Back navigation and list restoration | Verify CUS-18 - Back navigation and list restoration using the explicit actions and assertions in this test. | The UI/API behavior asserted for "CUS-18 - Back navigation and list restoration" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/customers/admin-validate-customer-details.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| CUS-01 | Admin - CUS-01 - Customer List navigation | Verify CUS-01 - Customer List navigation using the explicit actions and assertions in this test. | The UI/API behavior asserted for "CUS-01 - Customer List navigation" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/customers/admin-validate-customer-list.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| CUS-02 | Admin - CUS-02 - Headers and controls | Verify CUS-02 - Headers and controls using the explicit actions and assertions in this test. | The UI/API behavior asserted for "CUS-02 - Headers and controls" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/customers/admin-validate-customer-list.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| CUS-03 | Admin - CUS-03 - API and UI consistency | Verify CUS-03 - API and UI consistency using the explicit actions and assertions in this test. | The UI/API behavior asserted for "CUS-03 - API and UI consistency" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/customers/admin-validate-customer-list.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| CUS-04 | Admin - CUS-04 - Summary counts and sync date | Verify CUS-04 - Summary counts and sync date using the explicit actions and assertions in this test. | The UI/API behavior asserted for "CUS-04 - Summary counts and sync date" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/customers/admin-validate-customer-list.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| CUS-05 | Admin - CUS-05 - Customer name search | Verify CUS-05 - Customer name search using the explicit actions and assertions in this test. | The UI/API behavior asserted for "CUS-05 - Customer name search" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/customers/admin-validate-customer-list.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| CUS-06 | Admin - CUS-06 - Invalid search | Verify CUS-06 - Invalid search using the explicit actions and assertions in this test. | The stated validation, access, or boundary behavior matches the assertions; write-sensitive requests remain protected. | Admin | Authenticated (Admin) | tests/customers/admin-validate-customer-list.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| CUS-07 | Admin - CUS-07 - Search reset | Verify CUS-07 - Search reset using the explicit actions and assertions in this test. | The UI/API behavior asserted for "CUS-07 - Search reset" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/customers/admin-validate-customer-list.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| CUS-08 | Admin - CUS-08 - Next page and return | Verify CUS-08 - Next page and return using the explicit actions and assertions in this test. | The UI/API behavior asserted for "CUS-08 - Next page and return" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/customers/admin-validate-customer-list.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| CUS-09 | Admin - CUS-09 - Last page boundaries | Verify CUS-09 - Last page boundaries using the explicit actions and assertions in this test. | The UI/API behavior asserted for "CUS-09 - Last page boundaries" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/customers/admin-validate-customer-list.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| CUS-10 | Admin - CUS-10 - Page size options and reset | Verify CUS-10 - Page size options and reset using the explicit actions and assertions in this test. | The UI/API behavior asserted for "CUS-10 - Page size options and reset" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/customers/admin-validate-customer-list.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
<!-- END GENERATED INVENTORY -->

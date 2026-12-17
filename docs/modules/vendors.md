# Vendors

## Module Purpose

Vendor list and vendor workflows.

## Data Safety

Preserve network mutation protection and avoid persistent vendor changes.
<!-- BEGIN GENERATED INVENTORY -->
## Generated Inventory

- Discovered project executions: **17**
- Scenario statuses: **Discovered; runtime verification pending**

### Roles Covered

- Admin

### Execution

Local interactive command:

```powershell
npx playwright test tests/vendors --headed --workers=1
```

Runtime verification after restructuring is pending; discovery does not mean tests passed.

### Static API Path Patterns

- `/api/proxy/customers`

These are source references, not runtime network evidence.

### Source Files

- `tests/vendors/admin-inspect-vendors.authenticated.spec.ts`
- `tests/vendors/admin-validate-vendor-details.authenticated.spec.ts`
- `tests/vendors/admin-validate-vendor-list.authenticated.spec.ts`

### Complete Scenario Inventory

| Test ID | Scenario | Objective | Expected Result | Role | Execution Context | Source File | Primary Category | Execution Status | Conditional Skip | Known Defect Reference | Tags |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Not assigned | Admin - Inspect Vendors module | Verify Inspect Vendors module using the explicit actions and assertions in this test. | The read-only observations and explicit readiness/data-safety assertions in this scenario are recorded; inspection alone is not full functional verification. | Admin | Authenticated (Admin) | tests/vendors/admin-inspect-vendors.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| VEN-09 | Admin - VEN-09 - Vendor Details navigation | Verify VEN-09 - Vendor Details navigation using the explicit actions and assertions in this test. | The UI/API behavior asserted for "VEN-09 - Vendor Details navigation" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/vendors/admin-validate-vendor-details.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| VEN-10 | Admin - VEN-10 - Individual identity and API consistency | Verify VEN-10 - Individual identity and API consistency using the explicit actions and assertions in this test. | The UI/API behavior asserted for "VEN-10 - Individual identity and API consistency" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/vendors/admin-validate-vendor-details.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| VEN-11 | Admin - VEN-11 - Company identity and API consistency | Verify VEN-11 - Company identity and API consistency using the explicit actions and assertions in this test. | The UI/API behavior asserted for "VEN-11 - Company identity and API consistency" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/vendors/admin-validate-vendor-details.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| VEN-12 | Admin - VEN-12 - Contact information and missing values | Verify VEN-12 - Contact information and missing values using the explicit actions and assertions in this test. | The stated validation, access, or boundary behavior matches the assertions; write-sensitive requests remain protected. | Admin | Authenticated (Admin) | tests/vendors/admin-validate-vendor-details.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| VEN-13 | Admin - VEN-13 - Primary address consistency | Verify VEN-13 - Primary address consistency using the explicit actions and assertions in this test. | The UI/API behavior asserted for "VEN-13 - Primary address consistency" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/vendors/admin-validate-vendor-details.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| VEN-14 | Admin - VEN-14 - Child address and location consistency | Verify VEN-14 - Child address and location consistency using the explicit actions and assertions in this test. | The UI/API behavior asserted for "VEN-14 - Child address and location consistency" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/vendors/admin-validate-vendor-details.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| VEN-15 | Admin - VEN-15 - Read-only controls | Verify VEN-15 - Read-only controls using the explicit actions and assertions in this test. | The UI/API behavior asserted for "VEN-15 - Read-only controls" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/vendors/admin-validate-vendor-details.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| VEN-16 | Admin - VEN-16 - Back navigation and list restoration | Verify VEN-16 - Back navigation and list restoration using the explicit actions and assertions in this test. | The UI/API behavior asserted for "VEN-16 - Back navigation and list restoration" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/vendors/admin-validate-vendor-details.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| VEN-01 | Admin - VEN-01 - Vendor List navigation and controls | Verify VEN-01 - Vendor List navigation and controls using the explicit actions and assertions in this test. | The UI/API behavior asserted for "VEN-01 - Vendor List navigation and controls" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/vendors/admin-validate-vendor-list.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| VEN-02 | Admin - VEN-02 - API/UI consistency, summary counts and sync date | Verify VEN-02 - API/UI consistency, summary counts and sync date using the explicit actions and assertions in this test. | The UI/API behavior asserted for "VEN-02 - API/UI consistency, summary counts and sync date" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/vendors/admin-validate-vendor-list.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| VEN-03 | Admin - VEN-03 - Vendor name search | Verify VEN-03 - Vendor name search using the explicit actions and assertions in this test. | The UI/API behavior asserted for "VEN-03 - Vendor name search" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/vendors/admin-validate-vendor-list.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| VEN-04 | Admin - VEN-04 - Invalid search | Verify VEN-04 - Invalid search using the explicit actions and assertions in this test. | The stated validation, access, or boundary behavior matches the assertions; write-sensitive requests remain protected. | Admin | Authenticated (Admin) | tests/vendors/admin-validate-vendor-list.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| VEN-05 | Admin - VEN-05 - Search reset | Verify VEN-05 - Search reset using the explicit actions and assertions in this test. | The UI/API behavior asserted for "VEN-05 - Search reset" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/vendors/admin-validate-vendor-list.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| VEN-06 | Admin - VEN-06 - Next page and return | Verify VEN-06 - Next page and return using the explicit actions and assertions in this test. | The UI/API behavior asserted for "VEN-06 - Next page and return" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/vendors/admin-validate-vendor-list.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| VEN-07 | Admin - VEN-07 - Last page boundaries | Verify VEN-07 - Last page boundaries using the explicit actions and assertions in this test. | The UI/API behavior asserted for "VEN-07 - Last page boundaries" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/vendors/admin-validate-vendor-list.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| VEN-08 | Admin - VEN-08 - Page size options and reset | Verify VEN-08 - Page size options and reset using the explicit actions and assertions in this test. | The UI/API behavior asserted for "VEN-08 - Page size options and reset" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/vendors/admin-validate-vendor-list.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
<!-- END GENERATED INVENTORY -->

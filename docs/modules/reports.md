# Reports

## Module Purpose

Report pages, filters and read-only reporting behavior.

## Data Safety

Reports are treated as read-only; verify the source assertions rather than inferring untested behavior.
<!-- BEGIN GENERATED INVENTORY -->
## Generated Inventory

- Discovered project executions: **25**
- Scenario statuses: **Discovered; runtime verification pending**

### Roles Covered

- Admin

### Execution

Local interactive command:

```powershell
npx playwright test tests/reports --headed --workers=1
```

Runtime verification after restructuring is pending; discovery does not mean tests passed.

### Static API Path Patterns

- `/api/proxy/`
- `/api/proxy/reports/`
- `/api/proxy/reports/asset-inventory`
- `/api/proxy/reports/customer-delivery`
- `/api/proxy/reports/scan-verification-audit`

These are source references, not runtime network evidence.

### Source Files

- `tests/diagnostics/reports/admin-inspect-reports.authenticated.spec.ts`
- `tests/reports/admin-validate-asset-reports.authenticated.spec.ts`
- `tests/reports/admin-validate-asset-scan-report.authenticated.spec.ts`
- `tests/reports/admin-validate-customer-reports.authenticated.spec.ts`
- `tests/reports/admin-validate-vendor-reports.authenticated.spec.ts`

### Complete Scenario Inventory

| Test ID | Scenario | Objective | Expected Result | Role | Execution Context | Source File | Primary Category | Execution Status | Conditional Skip | Known Defect Reference | Tags |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Not assigned | Admin - Inspect Reports screens and read APIs | Verify Inspect Reports screens and read APIs using the explicit actions and assertions in this test. | The read-only observations and explicit readiness/data-safety assertions in this scenario are recorded; inspection alone is not full functional verification. | Admin | Authenticated diagnostic (Admin) | tests/diagnostics/reports/admin-inspect-reports.authenticated.spec.ts | Diagnostic | Discovered; runtime verification pending | None found | None identified | diagnostic, admin, ui, api |
| REP-01 | Admin - REP-01 - Report navigation | Verify REP-01 - Report navigation using the explicit actions and assertions in this test. | The UI/API behavior asserted for "REP-01 - Report navigation" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/reports/admin-validate-asset-reports.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| REP-02 | Admin - REP-02 - Headers and default controls | Verify REP-02 - Headers and default controls using the explicit actions and assertions in this test. | The UI/API behavior asserted for "REP-02 - Headers and default controls" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/reports/admin-validate-asset-reports.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| REP-03 | Admin - REP-03 - Inventory counts and API mapping | Verify REP-03 - Inventory counts and API mapping using the explicit actions and assertions in this test. | The UI/API behavior asserted for "REP-03 - Inventory counts and API mapping" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/reports/admin-validate-asset-reports.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| REP-04 | Admin - REP-04 - Branch filter | Verify REP-04 - Branch filter using the explicit actions and assertions in this test. | The UI/API behavior asserted for "REP-04 - Branch filter" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/reports/admin-validate-asset-reports.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| REP-05 | Admin - REP-05 - Type filter | Verify REP-05 - Type filter using the explicit actions and assertions in this test. | The UI/API behavior asserted for "REP-05 - Type filter" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/reports/admin-validate-asset-reports.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| REP-06 | Admin - REP-06 - Product code search | Verify REP-06 - Product code search using the explicit actions and assertions in this test. | The UI/API behavior asserted for "REP-06 - Product code search" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/reports/admin-validate-asset-reports.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| REP-07 | Admin - REP-07 - Invalid search and reset | Verify REP-07 - Invalid search and reset using the explicit actions and assertions in this test. | The stated validation, access, or boundary behavior matches the assertions; write-sensitive requests remain protected. | Admin | Authenticated (Admin) | tests/reports/admin-validate-asset-reports.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| REP-08 | Admin - REP-08 - Pagination forward and back | Verify REP-08 - Pagination forward and back using the explicit actions and assertions in this test. | The UI/API behavior asserted for "REP-08 - Pagination forward and back" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/reports/admin-validate-asset-reports.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| REP-09 | Admin - REP-09 - Page sizes | Verify REP-09 - Page sizes using the explicit actions and assertions in this test. | The UI/API behavior asserted for "REP-09 - Page sizes" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/reports/admin-validate-asset-reports.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| REP-10 | Admin - REP-10 - Positive and zero count drill-down controls | Verify REP-10 - Positive and zero count drill-down controls using the explicit actions and assertions in this test. | The UI/API behavior asserted for "REP-10 - Positive and zero count drill-down controls" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/reports/admin-validate-asset-reports.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| REP-21 | Admin - REP-21 - Scan report navigation and defaults | Verify REP-21 - Scan report navigation and defaults using the explicit actions and assertions in this test. | The UI/API behavior asserted for "REP-21 - Scan report navigation and defaults" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/reports/admin-validate-asset-scan-report.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| REP-22 | Admin - REP-22 - Audit summary arithmetic and user mapping | Verify REP-22 - Audit summary arithmetic and user mapping using the explicit actions and assertions in this test. | The UI/API behavior asserted for "REP-22 - Audit summary arithmetic and user mapping" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/reports/admin-validate-asset-scan-report.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| REP-23 | Admin - REP-23 - Scan group consistency | Verify REP-23 - Scan group consistency using the explicit actions and assertions in this test. | The UI/API behavior asserted for "REP-23 - Scan group consistency" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/reports/admin-validate-asset-scan-report.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| REP-24 | Admin - REP-24 - Page size and order type controls | Verify REP-24 - Page size and order type controls using the explicit actions and assertions in this test. | The UI/API behavior asserted for "REP-24 - Page size and order type controls" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/reports/admin-validate-asset-scan-report.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| REP-11 | Admin - REP-11 - Customer report navigation and defaults | Verify REP-11 - Customer report navigation and defaults using the explicit actions and assertions in this test. | The UI/API behavior asserted for "REP-11 - Customer report navigation and defaults" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/reports/admin-validate-customer-reports.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| REP-12 | Admin - REP-12 - Delivery API and UI mapping | Verify REP-12 - Delivery API and UI mapping using the explicit actions and assertions in this test. | The UI/API behavior asserted for "REP-12 - Delivery API and UI mapping" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/reports/admin-validate-customer-reports.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| REP-13 | Admin - REP-13 - Customer search and restoration | Verify REP-13 - Customer search and restoration using the explicit actions and assertions in this test. | The UI/API behavior asserted for "REP-13 - Customer search and restoration" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/reports/admin-validate-customer-reports.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| REP-14 | Admin - REP-14 - Branch filter | Verify REP-14 - Branch filter using the explicit actions and assertions in this test. | The UI/API behavior asserted for "REP-14 - Branch filter" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/reports/admin-validate-customer-reports.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| REP-15 | Admin - REP-15 - Rental lost and damage tabs | Verify REP-15 - Rental lost and damage tabs using the explicit actions and assertions in this test. | The UI/API behavior asserted for "REP-15 - Rental lost and damage tabs" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/reports/admin-validate-customer-reports.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| REP-16 | Admin - REP-16 - Page sizes and count drilldown | Verify REP-16 - Page sizes and count drilldown using the explicit actions and assertions in this test. | The UI/API behavior asserted for "REP-16 - Page sizes and count drilldown" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/reports/admin-validate-customer-reports.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| REP-17 | Admin - REP-17 - Vendor report navigation and defaults | Verify REP-17 - Vendor report navigation and defaults using the explicit actions and assertions in this test. | The UI/API behavior asserted for "REP-17 - Vendor report navigation and defaults" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/reports/admin-validate-vendor-reports.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| REP-18 | Admin - REP-18 - Delivery API and UI mapping | Verify REP-18 - Delivery API and UI mapping using the explicit actions and assertions in this test. | The UI/API behavior asserted for "REP-18 - Delivery API and UI mapping" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/reports/admin-validate-vendor-reports.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| REP-19 | Admin - REP-19 - Vendor search, branch filter and restoration | Verify REP-19 - Vendor search, branch filter and restoration using the explicit actions and assertions in this test. | The UI/API behavior asserted for "REP-19 - Vendor search, branch filter and restoration" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/reports/admin-validate-vendor-reports.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| REP-20 | Admin - REP-20 - Lost and damage tabs | Verify REP-20 - Lost and damage tabs using the explicit actions and assertions in this test. | The UI/API behavior asserted for "REP-20 - Lost and damage tabs" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/reports/admin-validate-vendor-reports.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
<!-- END GENERATED INVENTORY -->

# Rental Rates

## Module Purpose

Rental Rate list, forms, validation and scheduling.

## Data Safety

Do not create or modify persistent rental rates; intercepted payload assertions remain non-persistent.
<!-- BEGIN GENERATED INVENTORY -->
## Generated Inventory

- Discovered project executions: **15**
- Scenario statuses: **Discovered; runtime verification pending**

### Roles Covered

- Admin

### Execution

Local interactive command:

```powershell
npx playwright test tests/rental-rates --headed --workers=1
```

Runtime verification after restructuring is pending; discovery does not mean tests passed.

### Static API Path Patterns

- `/api/proxy/`

These are source references, not runtime network evidence.

### Source Files

- `tests/rental-rates/admin-inspect-rental-rates.authenticated.spec.ts`
- `tests/rental-rates/admin-validate-customer-rates.authenticated.spec.ts`
- `tests/rental-rates/admin-validate-rate-list.authenticated.spec.ts`
- `tests/rental-rates/admin-validate-rate-scheduling.authenticated.spec.ts`

### Complete Scenario Inventory

| Test ID | Scenario | Objective | Expected Result | Role | Execution Context | Source File | Primary Category | Execution Status | Conditional Skip | Known Defect Reference | Tags |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Not assigned | Admin - Inspect Rental Rates management | Verify Inspect Rental Rates management using the explicit actions and assertions in this test. | The read-only observations and explicit readiness/data-safety assertions in this scenario are recorded; inspection alone is not full functional verification. | Admin | Authenticated (Admin) | tests/rental-rates/admin-inspect-rental-rates.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| RR-12 | Admin - RR-12 - Customer rate listing and API consistency | Verify RR-12 - Customer rate listing and API consistency using the explicit actions and assertions in this test. | The UI/API behavior asserted for "RR-12 - Customer rate listing and API consistency" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/rental-rates/admin-validate-customer-rates.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| RR-13 | Admin - RR-13 - Customer selector inspection and cancel | Verify RR-13 - Customer selector inspection and cancel using the explicit actions and assertions in this test. | The read-only observations and explicit readiness/data-safety assertions in this scenario are recorded; inspection alone is not full functional verification. | Admin | Authenticated (Admin) | tests/rental-rates/admin-validate-customer-rates.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| RR-14 | Admin - RR-14 - Existing customer override details | Verify RR-14 - Existing customer override details using the explicit actions and assertions in this test. | The UI/API behavior asserted for "RR-14 - Existing customer override details" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/rental-rates/admin-validate-customer-rates.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| RR-01 | Admin - RR-01 - Rental Rates navigation | Verify RR-01 - Rental Rates navigation using the explicit actions and assertions in this test. | The UI/API behavior asserted for "RR-01 - Rental Rates navigation" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/rental-rates/admin-validate-rate-list.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| RR-02 | Admin - RR-02 - Asset Type rate API and table | Verify RR-02 - Asset Type rate API and table using the explicit actions and assertions in this test. | The UI/API behavior asserted for "RR-02 - Asset Type rate API and table" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/rental-rates/admin-validate-rate-list.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| RR-03 | Admin - RR-03 - Rate name and code search | Verify RR-03 - Rate name and code search using the explicit actions and assertions in this test. | The UI/API behavior asserted for "RR-03 - Rate name and code search" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/rental-rates/admin-validate-rate-list.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| RR-04 | Admin - RR-04 - Invalid search and reset | Verify RR-04 - Invalid search and reset using the explicit actions and assertions in this test. | The stated validation, access, or boundary behavior matches the assertions; write-sensitive requests remain protected. | Admin | Authenticated (Admin) | tests/rental-rates/admin-validate-rate-list.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| RR-05 | Admin - RR-05 - Add rate eligibility and disabled state | Verify RR-05 - Add rate eligibility and disabled state using the explicit actions and assertions in this test. | The UI/API behavior asserted for "RR-05 - Add rate eligibility and disabled state" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/rental-rates/admin-validate-rate-list.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| RR-06 | Admin - RR-06 - Schedule form defaults and constraints | Verify RR-06 - Schedule form defaults and constraints using the explicit actions and assertions in this test. | The UI/API behavior asserted for "RR-06 - Schedule form defaults and constraints" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/rental-rates/admin-validate-rate-scheduling.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| RR-07 | Admin - RR-07 - Mandatory rate | Verify RR-07 - Mandatory rate using the explicit actions and assertions in this test. | The UI/API behavior asserted for "RR-07 - Mandatory rate" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/rental-rates/admin-validate-rate-scheduling.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| RR-08 | Admin - RR-08 - Negative and zero rates rejected | Verify RR-08 - Negative and zero rates rejected using the explicit actions and assertions in this test. | The stated validation, access, or boundary behavior matches the assertions; write-sensitive requests remain protected. | Admin | Authenticated (Admin) | tests/rental-rates/admin-validate-rate-scheduling.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| RR-09 | Admin - RR-09 - Minimum and decimal scheduling payloads | Verify RR-09 - Minimum and decimal scheduling payloads using the explicit actions and assertions in this test. | The captured request payload matches the asserted contract; the intercepted request is not a persistent application change. | Admin | Authenticated (Admin) | tests/rental-rates/admin-validate-rate-scheduling.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| RR-10 | Admin - RR-10 - Rate schedule cancel and reset | Verify RR-10 - Rate schedule cancel and reset using the explicit actions and assertions in this test. | The UI/API behavior asserted for "RR-10 - Rate schedule cancel and reset" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/rental-rates/admin-validate-rate-scheduling.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| RR-11 | Admin - RR-11 - Rate history action | Verify RR-11 - Rate history action using the explicit actions and assertions in this test. | The UI/API behavior asserted for "RR-11 - Rate history action" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/rental-rates/admin-validate-rate-scheduling.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
<!-- END GENERATED INVENTORY -->

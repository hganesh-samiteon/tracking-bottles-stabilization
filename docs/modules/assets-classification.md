# Assets - Classification

## Module Purpose

Asset classification and validation behavior.

## Data Safety

Do not persist asset changes; retain mutation protection.
<!-- BEGIN GENERATED INVENTORY -->
## Generated Inventory

- Discovered project executions: **15**
- Scenario statuses: **Discovered; runtime verification pending**

### Roles Covered

- Admin

### Execution

Local interactive command:

```powershell
npx playwright test tests/assets/classification --headed --workers=1
```

Runtime verification after restructuring is pending; discovery does not mean tests passed.

### Static API Path Patterns

- `/api/proxy/`

These are source references, not runtime network evidence.

### Source Files

- `tests/assets/classification/admin-inspect-asset-classification.authenticated.spec.ts`
- `tests/assets/classification/admin-validate-asset-types.authenticated.spec.ts`
- `tests/assets/classification/admin-validate-product-classification.authenticated.spec.ts`

### Complete Scenario Inventory

| Test ID | Scenario | Objective | Expected Result | Role | Execution Context | Source File | Primary Category | Execution Status | Conditional Skip | Known Defect Reference | Tags |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Not assigned | Admin - Inspect Asset Classification management | Verify Inspect Asset Classification management using the explicit actions and assertions in this test. | The read-only observations and explicit readiness/data-safety assertions in this scenario are recorded; inspection alone is not full functional verification. | Admin | Authenticated (Admin) | tests/assets/classification/admin-inspect-asset-classification.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| AC-01 | Admin - AC-01 - Screen and tabs | Verify the Asset Classification Type tab, search control and Add Type action are accessible. | The Type tab is active and the expected controls are visible with no blocked write requests. | Admin | Authenticated (Admin) | tests/assets/classification/admin-validate-asset-types.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| AC-02 | Admin - AC-02 - Type API and table | Verify the Asset Type API data is rendered consistently in the table. | Type API data and table rows match. | Admin | Authenticated (Admin) | tests/assets/classification/admin-validate-asset-types.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| AC-03 | Admin - AC-03 - Type search and reset | Verify Asset Type search and reset behavior. | The table reflects the search result and resets to the complete list. | Admin | Authenticated (Admin) | tests/assets/classification/admin-validate-asset-types.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| AC-04 | Admin - AC-04 - Create form defaults and cancel | Verify the Add Type form defaults and cancellation behavior. | The form opens with the expected controls and cancellation makes no write. | Admin | Authenticated (Admin) | tests/assets/classification/admin-validate-asset-types.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| AC-05 | Admin - AC-05 - Mandatory type name | Verify a missing Asset Type name prevents submission. | Submission is prevented and no application write is captured. | Admin | Authenticated (Admin) | tests/assets/classification/admin-validate-asset-types.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| AC-06 | Admin - AC-06 - Negative weight validation | Verify negative Asset Type weight validation remains enforced. | The negative weight is rejected and no application write is captured. | Admin | Authenticated (Admin) | tests/assets/classification/admin-validate-asset-types.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | ASSET-BUG-006 | None |
| AC-07 | Admin - AC-07 - Cylinder type creation payload | Verify the Cylinder Asset Type creation payload contract. | The payload matches the selected Cylinder form values and no persistent write occurs. | Admin | Authenticated (Admin) | tests/assets/classification/admin-validate-asset-types.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| AC-08 | Admin - AC-08 - Pallet type creation payload | Verify the Pallet Asset Type creation payload contract. | The payload matches the selected Pallet form values and no persistent write occurs. | Admin | Authenticated (Admin) | tests/assets/classification/admin-validate-asset-types.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| AC-09 | Admin - AC-09 - Existing type edit and reset | Verify editing an existing Asset Type resets correctly. | The reopened form matches the original state after cancellation. | Admin | Authenticated (Admin) | tests/assets/classification/admin-validate-asset-types.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| AC-10 | Admin - AC-10 - Type update and active status payload | Verify Asset Type update and active-status payloads. | The payload reflects the edited values and status; no persistent update occurs. | Admin | Authenticated (Admin) | tests/assets/classification/admin-validate-asset-types.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| AC-11 | Admin - AC-11 - Product API and table | Verify the Product API and table consistency. | Product API data and table rows match. | Admin | Authenticated (Admin) | tests/assets/classification/admin-validate-product-classification.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| AC-12 | Admin - AC-12 - Product search and reset | Verify Product search and reset behavior. | Search results match and resetting restores the baseline list. | Admin | Authenticated (Admin) | tests/assets/classification/admin-validate-product-classification.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| AC-13 | Admin - AC-13 - Product filter by asset type | Verify Product filtering by Asset Type. | Only products mapped to the selected Asset Type are displayed. | Admin | Authenticated (Admin) | tests/assets/classification/admin-validate-product-classification.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| AC-14 | Admin - AC-14 - Product mapping dialog and cancel | Verify the Product mapping dialog and cancellation behavior. | The dialog opens and cancellation performs no mapping write. | Admin | Authenticated (Admin) | tests/assets/classification/admin-validate-product-classification.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
<!-- END GENERATED INVENTORY -->

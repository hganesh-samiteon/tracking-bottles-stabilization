# Assets - Templates

## Module Purpose

Asset template list, details, form validation and template integration.

## Data Safety

Write requests are protected or intercepted; no persistent template changes.
<!-- BEGIN GENERATED INVENTORY -->
## Generated Inventory

- Discovered project executions: **17**
- Scenario statuses: **Discovered; runtime verification pending**

### Roles Covered

- Admin

### Execution

Local interactive command:

```powershell
npx playwright test tests/assets/templates --headed --workers=1
```

Runtime verification after restructuring is pending; discovery does not mean tests passed.

### Static API Path Patterns

No literal endpoint patterns identified

These are source references, not runtime network evidence.

### Source Files

- `tests/assets/templates/admin-inspect-asset-templates.authenticated.spec.ts`
- `tests/assets/templates/admin-validate-template-creation.authenticated.spec.ts`
- `tests/assets/templates/admin-validate-template-list.authenticated.spec.ts`
- `tests/assets/templates/admin-validate-template-management.authenticated.spec.ts`

### Complete Scenario Inventory

| Test ID | Scenario | Objective | Expected Result | Role | Execution Context | Source File | Primary Category | Execution Status | Conditional Skip | Known Defect Reference | Tags |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Not assigned | Admin - Inspect Asset Templates management | Verify Inspect Asset Templates management using the explicit actions and assertions in this test. | The read-only observations and explicit readiness/data-safety assertions in this scenario are recorded; inspection alone is not full functional verification. | Admin | Authenticated (Admin) | tests/assets/templates/admin-inspect-asset-templates.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| AT-10 | Admin - AT-10 - Cylinder creation form | Exercise each generated case using its scenario data while preserving the original ID, role, inputs, and assertions. | Each generated case satisfies the assertions for its declared scenario data; an intercepted request does not imply persistence. | Admin | Authenticated (Admin) | tests/assets/templates/admin-validate-template-creation.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| AT-11 | Admin - AT-11 - Pallet creation form | Exercise each generated case using its scenario data while preserving the original ID, role, inputs, and assertions. | Each generated case satisfies the assertions for its declared scenario data; an intercepted request does not imply persistence. | Admin | Authenticated (Admin) | tests/assets/templates/admin-validate-template-creation.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| AT-12 | Admin - AT-12 - Mandatory fields prevent submission | Verify mandatory template fields prevent submission. | Submission is prevented and no template write is captured. | Admin | Authenticated (Admin) | tests/assets/templates/admin-validate-template-creation.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| AT-13 | Admin - AT-13 - Creation payloads | Verify template creation payload contracts. | Captured payloads match each form configuration and no persistent write occurs. | Admin | Authenticated (Admin) | tests/assets/templates/admin-validate-template-creation.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| AT-01 | Admin - AT-01 - Template screen access | Verify the Asset Templates screen is accessible with required controls. | The screen and controls are visible. | Admin | Authenticated (Admin) | tests/assets/templates/admin-validate-template-list.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| AT-02 | Admin - AT-02 - Table headers and actions | Verify the Asset Templates table headers and action controls. | The expected headers and actions are present. | Admin | Authenticated (Admin) | tests/assets/templates/admin-validate-template-list.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| AT-03 | Admin - AT-03 - API and table consistency | Verify Asset Template API data matches rendered table rows. | The API list and table contain consistent template records. | Admin | Authenticated (Admin) | tests/assets/templates/admin-validate-template-list.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| AT-04 | Admin - AT-04 - Search template name | Verify template-name search. | Only the matching template is displayed. | Admin | Authenticated (Admin) | tests/assets/templates/admin-validate-template-list.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| AT-05 | Admin - AT-05 - Invalid search | Verify invalid template search behavior. | The result is empty and the UI reports the search result correctly. | Admin | Authenticated (Admin) | tests/assets/templates/admin-validate-template-list.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| AT-06 | Admin - AT-06 - Clear search | Verify clearing template search restores the list. | The complete template list is restored. | Admin | Authenticated (Admin) | tests/assets/templates/admin-validate-template-list.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| AT-07 | Admin - AT-07 - Cylinder filter | Exercise each generated case using its scenario data while preserving the original ID, role, inputs, and assertions. | Each generated case satisfies the assertions for its declared scenario data; an intercepted request does not imply persistence. | Admin | Authenticated (Admin) | tests/assets/templates/admin-validate-template-list.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| AT-08 | Admin - AT-08 - Pallet filter | Exercise each generated case using its scenario data while preserving the original ID, role, inputs, and assertions. | Each generated case satisfies the assertions for its declared scenario data; an intercepted request does not imply persistence. | Admin | Authenticated (Admin) | tests/assets/templates/admin-validate-template-list.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| AT-09 | Admin - AT-09 - Restore All Types | Verify restoring All Types clears the kind filter. | The full template list is restored. | Admin | Authenticated (Admin) | tests/assets/templates/admin-validate-template-list.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| AT-14 | Admin - AT-14 - Existing template edit and reset | Verify existing template edit/reset behavior. | The reopened form matches the original state. | Admin | Authenticated (Admin) | tests/assets/templates/admin-validate-template-management.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| AT-15 | Admin - AT-15 - Template update request | Verify the template update request payload. | The request reflects the intended template fields and no persistent update occurs. | Admin | Authenticated (Admin) | tests/assets/templates/admin-validate-template-management.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| AT-16 | Admin - AT-16 - Delete cancellation safety | Verify delete cancellation remains safe. | The dialog closes without any delete request. | Admin | Authenticated (Admin) | tests/assets/templates/admin-validate-template-management.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
<!-- END GENERATED INVENTORY -->

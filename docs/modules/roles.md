# Roles

## Module Purpose

Role list, creation, validation and permission matrix behavior.

## Data Safety

Do not create or modify persistent roles; sidebar visibility alone is not proof of CRUD authorization.
<!-- BEGIN GENERATED INVENTORY -->
## Generated Inventory

- Discovered project executions: **17**
- Scenario statuses: **Discovered; runtime verification pending**

### Roles Covered

- Admin

### Execution

Local interactive command:

```powershell
npx playwright test tests/roles --headed --workers=1
```

Runtime verification after restructuring is pending; discovery does not mean tests passed.

### Static API Path Patterns

- `/api/proxy/roles`

These are source references, not runtime network evidence.

### Source Files

- `tests/roles/admin-inspect-roles.authenticated.spec.ts`
- `tests/roles/admin-validate-role-creation-and-permissions.authenticated.spec.ts`
- `tests/roles/admin-validate-role-list.authenticated.spec.ts`

### Complete Scenario Inventory

| Test ID | Scenario | Objective | Expected Result | Role | Execution Context | Source File | Primary Category | Execution Status | Conditional Skip | Known Defect Reference | Tags |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Not assigned | Admin - Inspect Roles and permission matrix | Verify Inspect Roles and permission matrix using the explicit actions and assertions in this test. | The read-only observations and explicit readiness/data-safety assertions in this scenario are recorded; inspection alone is not full functional verification. | Admin | Authenticated (Admin) | tests/roles/admin-inspect-roles.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| ROL-07 | Admin - ROL-07 - Add Role form defaults | Verify ROL-07 - Add Role form defaults using the explicit actions and assertions in this test. | The UI/API behavior asserted for "ROL-07 - Add Role form defaults" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/roles/admin-validate-role-creation-and-permissions.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| ROL-08 | Admin - ROL-08 - Mandatory fields | Verify ROL-08 - Mandatory fields using the explicit actions and assertions in this test. | The UI/API behavior asserted for "ROL-08 - Mandatory fields" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/roles/admin-validate-role-creation-and-permissions.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| ROL-09 | Admin - ROL-09 - Whitespace name | Verify ROL-09 - Whitespace name using the explicit actions and assertions in this test. | The UI/API behavior asserted for "ROL-09 - Whitespace name" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/roles/admin-validate-role-creation-and-permissions.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| ROL-10 | Admin - ROL-10 - Level lower boundary | Verify ROL-10 - Level lower boundary using the explicit actions and assertions in this test. | The stated validation, access, or boundary behavior matches the assertions; write-sensitive requests remain protected. | Admin | Authenticated (Admin) | tests/roles/admin-validate-role-creation-and-permissions.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| ROL-11 | Admin - ROL-11 - Module matrix structure | Verify ROL-11 - Module matrix structure using the explicit actions and assertions in this test. | The UI/API behavior asserted for "ROL-11 - Module matrix structure" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/roles/admin-validate-role-creation-and-permissions.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| ROL-12 | Admin - ROL-12 - Individual permission toggle | Verify ROL-12 - Individual permission toggle using the explicit actions and assertions in this test. | The role's asserted access or denial matches this scenario; sidebar visibility alone is not treated as API authorization. | Admin | Authenticated (Admin) | tests/roles/admin-validate-role-creation-and-permissions.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| ROL-13 | Admin - ROL-13 - Multiple module selection | Verify ROL-13 - Multiple module selection using the explicit actions and assertions in this test. | The UI/API behavior asserted for "ROL-13 - Multiple module selection" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/roles/admin-validate-role-creation-and-permissions.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| ROL-14 | Admin - ROL-14 - Role creation without permissions blocked | Verify ROL-14 - Role creation without permissions blocked using the explicit actions and assertions in this test. | The role's asserted access or denial matches this scenario; sidebar visibility alone is not treated as API authorization. | Admin | Authenticated (Admin) | tests/roles/admin-validate-role-creation-and-permissions.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| ROL-15 | Admin - ROL-15 - Role creation with permissions blocked | Verify ROL-15 - Role creation with permissions blocked using the explicit actions and assertions in this test. | The role's asserted access or denial matches this scenario; sidebar visibility alone is not treated as API authorization. | Admin | Authenticated (Admin) | tests/roles/admin-validate-role-creation-and-permissions.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| ROL-16 | Admin - ROL-16 - Cancel and reset draft permissions | Verify ROL-16 - Cancel and reset draft permissions using the explicit actions and assertions in this test. | The role's asserted access or denial matches this scenario; sidebar visibility alone is not treated as API authorization. | Admin | Authenticated (Admin) | tests/roles/admin-validate-role-creation-and-permissions.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| ROL-01 | Admin - ROL-01 - Roles navigation | Verify ROL-01 - Roles navigation using the explicit actions and assertions in this test. | The UI/API behavior asserted for "ROL-01 - Roles navigation" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/roles/admin-validate-role-list.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| ROL-02 | Admin - ROL-02 - Table headers and controls | Verify ROL-02 - Table headers and controls using the explicit actions and assertions in this test. | The UI/API behavior asserted for "ROL-02 - Table headers and controls" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/roles/admin-validate-role-list.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| ROL-03 | Admin - ROL-03 - Role API and UI mapping | Verify ROL-03 - Role API and UI mapping using the explicit actions and assertions in this test. | The UI/API behavior asserted for "ROL-03 - Role API and UI mapping" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/roles/admin-validate-role-list.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| ROL-04 | Admin - ROL-04 - Role count and unique identity | Verify ROL-04 - Role count and unique identity using the explicit actions and assertions in this test. | The UI/API behavior asserted for "ROL-04 - Role count and unique identity" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/roles/admin-validate-role-list.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| ROL-05 | Admin - ROL-05 - Existing role edit restrictions | Verify ROL-05 - Existing role edit restrictions using the explicit actions and assertions in this test. | The UI/API behavior asserted for "ROL-05 - Existing role edit restrictions" matches the scenario's stated expectation. | Admin | Authenticated (Admin) | tests/roles/admin-validate-role-list.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
| ROL-06 | Admin - ROL-06 - Permission access controls | Verify ROL-06 - Permission access controls using the explicit actions and assertions in this test. | The role's asserted access or denial matches this scenario; sidebar visibility alone is not treated as API authorization. | Admin | Authenticated (Admin) | tests/roles/admin-validate-role-list.authenticated.spec.ts | Functional | Discovered; runtime verification pending | None found | None identified | None |
<!-- END GENERATED INVENTORY -->

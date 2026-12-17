# Role Documentation

This index links execution-role inventories and separates authentication/setup/framework cases from role-specific application checks.

<!-- BEGIN GENERATED INVENTORY -->
## Discovered Execution Counts

| Execution role | Discovered executions | Documentation |
|---|---|---|
| Admin | 534 | [ADMIN.md](./ADMIN.md) |
| SuperAdmin | 5 | [SUPERADMIN.md](./SUPERADMIN.md) |
| Branch Manager | 12 | [BRANCH_MANAGER.md](./BRANCH_MANAGER.md) |
| Driver | 24 | [DRIVER.md](./DRIVER.md) |
| No application role / framework | 8 | Included below |

## No Application Role, Authentication, and Framework Scenarios

These rows are kept separate from role authorization claims. Authentication tests include unauthenticated login behavior; setup rows create local saved authentication state; framework examples are not product verification.

| Test ID | Scenario | Objective | Expected Result | Role | Execution Context | Source File | Primary Category | Execution Status | Conditional Skip | Known Defect Reference | Tags |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Not assigned | login screen should display all required elements | Verify login screen should display all required elements using the explicit actions and assertions in this test. | The login behavior for "login screen should display all required elements" matches the assertions in the test. | No authentication required | Unauthenticated login | tests/auth/login/login-screen.spec.ts | Authentication | Discovered; runtime verification pending | None found | None identified | None |
| Not assigned | Invalid password should not allow login | Verify Invalid password should not allow login using the explicit actions and assertions in this test. | The stated validation, access, or boundary behavior matches the assertions; write-sensitive requests remain protected. | No authentication required | Unauthenticated login | tests/auth/login/negative-login.spec.ts | Authentication | Discovered; runtime verification pending | None found | None identified | None |
| Not assigned | Invalid email should not allow login | Verify Invalid email should not allow login using the explicit actions and assertions in this test. | The stated validation, access, or boundary behavior matches the assertions; write-sensitive requests remain protected. | No authentication required | Unauthenticated login | tests/auth/login/negative-login.spec.ts | Authentication | Discovered; runtime verification pending | None found | None identified | None |
| Not assigned | Empty credentials should not allow login | Verify Empty credentials should not allow login using the explicit actions and assertions in this test. | The stated validation, access, or boundary behavior matches the assertions; write-sensitive requests remain protected. | No authentication required | Unauthenticated login | tests/auth/login/negative-login.spec.ts | Authentication | Discovered; runtime verification pending | None found | None identified | None |
| Not assigned | has title | Verify has title using the explicit actions and assertions in this test. | The UI/API behavior asserted for "has title" matches the scenario's stated expectation. | No authentication required | Unauthenticated | tests/smoke/example.spec.ts | Framework example | Discovered; runtime verification pending | None found | None identified | None |
| Not assigned | get started link | Verify get started link using the explicit actions and assertions in this test. | The UI/API behavior asserted for "get started link" matches the scenario's stated expectation. | No authentication required | Unauthenticated | tests/smoke/example.spec.ts | Framework example | Discovered; runtime verification pending | None found | None identified | None |
| Not assigned | Tracking Bottles application should load | Verify Tracking Bottles application should load using the explicit actions and assertions in this test. | The UI/API behavior asserted for "Tracking Bottles application should load" matches the scenario's stated expectation. | No authentication required | Unauthenticated | tests/smoke/app-smoke.spec.ts | Smoke | Discovered; runtime verification pending | None found | None identified | None |
| Not assigned | test credentials should be configured | Verify test credentials should be configured using the explicit actions and assertions in this test. | The UI/API behavior asserted for "test credentials should be configured" matches the scenario's stated expectation. | No authentication required | Unauthenticated | tests/smoke/env-check.spec.ts | Smoke | Discovered; runtime verification pending | None found | None identified | None |

## Counting and Evidence

- Each row is a Playwright project execution; project duplication would be counted separately.
- Authenticated assignment comes from configured projects and explicit role-specific scenario data.
- Sidebar visibility or navigation observations do not establish CRUD/API authorization. See [RBAC matrix](../RBAC_MATRIX.md).
- Discovery is not runtime verification.
<!-- END GENERATED INVENTORY -->

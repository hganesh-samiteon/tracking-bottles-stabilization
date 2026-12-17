# Authentication

## Module Purpose

Login success/failure and authentication boundary behavior.

## Data Safety

No application mutation; credentials must come from environment configuration and must not be committed.
<!-- BEGIN GENERATED INVENTORY -->
## Generated Inventory

- Discovered project executions: **9**
- Scenario statuses: **Discovered; runtime verification pending**

### Roles Covered

- Admin
- Branch Manager
- Driver
- No authentication required
- SuperAdmin

### Execution

Local interactive command:

```powershell
npm run test:auth -- --headed --workers=1
```

Runtime verification after restructuring is pending; discovery does not mean tests passed.

### Static API Path Patterns

No literal endpoint patterns identified

These are source references, not runtime network evidence.

### Source Files

- `tests/auth/login/login-screen.spec.ts`
- `tests/auth/login/login.spec.ts`
- `tests/auth/login/negative-login.spec.ts`
- `tests/auth/login/role-login.spec.ts`

### Complete Scenario Inventory

| Test ID | Scenario | Objective | Expected Result | Role | Execution Context | Source File | Primary Category | Execution Status | Conditional Skip | Known Defect Reference | Tags |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Not assigned | login screen should display all required elements | Verify login screen should display all required elements using the explicit actions and assertions in this test. | The login behavior for "login screen should display all required elements" matches the assertions in the test. | No authentication required | Unauthenticated login | tests/auth/login/login-screen.spec.ts | Authentication | Discovered; runtime verification pending | None found | None identified | None |
| Not assigned | Branch Manager should be able to sign in | Verify Branch Manager should be able to sign in using the explicit actions and assertions in this test. | The login behavior for "Branch Manager should be able to sign in" matches the assertions in the test. | Branch Manager | Unauthenticated login | tests/auth/login/login.spec.ts | Authentication | Discovered; runtime verification pending | None found | None identified | None |
| Not assigned | Invalid password should not allow login | Verify Invalid password should not allow login using the explicit actions and assertions in this test. | The stated validation, access, or boundary behavior matches the assertions; write-sensitive requests remain protected. | No authentication required | Unauthenticated login | tests/auth/login/negative-login.spec.ts | Authentication | Discovered; runtime verification pending | None found | None identified | None |
| Not assigned | Invalid email should not allow login | Verify Invalid email should not allow login using the explicit actions and assertions in this test. | The stated validation, access, or boundary behavior matches the assertions; write-sensitive requests remain protected. | No authentication required | Unauthenticated login | tests/auth/login/negative-login.spec.ts | Authentication | Discovered; runtime verification pending | None found | None identified | None |
| Not assigned | Empty credentials should not allow login | Verify Empty credentials should not allow login using the explicit actions and assertions in this test. | The stated validation, access, or boundary behavior matches the assertions; write-sensitive requests remain protected. | No authentication required | Unauthenticated login | tests/auth/login/negative-login.spec.ts | Authentication | Discovered; runtime verification pending | None found | None identified | None |
| Not assigned | Branch Manager should be able to sign in (parameterized case) | Exercise each generated case using its scenario data while preserving the original ID, role, inputs, and assertions. | Each generated case satisfies the assertions for its declared scenario data; an intercepted request does not imply persistence. | Branch Manager | Unauthenticated login | tests/auth/login/role-login.spec.ts | Authentication | Discovered; runtime verification pending | None found | None identified | None |
| Not assigned | Admin should be able to sign in (parameterized case) | Exercise each generated case using its scenario data while preserving the original ID, role, inputs, and assertions. | Each generated case satisfies the assertions for its declared scenario data; an intercepted request does not imply persistence. | Admin | Unauthenticated login | tests/auth/login/role-login.spec.ts | Authentication | Discovered; runtime verification pending | None found | None identified | None |
| Not assigned | Driver should be able to sign in (parameterized case) | Exercise each generated case using its scenario data while preserving the original ID, role, inputs, and assertions. | Each generated case satisfies the assertions for its declared scenario data; an intercepted request does not imply persistence. | Driver | Unauthenticated login | tests/auth/login/role-login.spec.ts | Authentication | Discovered; runtime verification pending | None found | None identified | None |
| Not assigned | SuperAdmin should be able to sign in (parameterized case) | Exercise each generated case using its scenario data while preserving the original ID, role, inputs, and assertions. | Each generated case satisfies the assertions for its declared scenario data; an intercepted request does not imply persistence. | SuperAdmin | Unauthenticated login | tests/auth/login/role-login.spec.ts | Authentication | Discovered; runtime verification pending | None found | None identified | None |
<!-- END GENERATED INVENTORY -->

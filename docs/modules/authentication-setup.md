# Authentication Setup

## Module Purpose

Role authentication setup and saved storage state used by dependent projects.

## Data Safety

Setup saves local browser authentication state only; it is not a business-data mutation.
<!-- BEGIN GENERATED INVENTORY -->
## Generated Inventory

- Discovered project executions: **4**
- Scenario statuses: **Discovered; runtime verification pending**

### Roles Covered

- Admin
- Branch Manager
- Driver
- SuperAdmin

### Execution

Local interactive command:

```powershell
npm run test:setup:roles -- --headed --workers=1
```

Runtime verification after restructuring is pending; discovery does not mean tests passed.

### Static API Path Patterns

No literal endpoint patterns identified

These are source references, not runtime network evidence.

### Source Files

- `tests/setup/auth.setup.ts`

### Complete Scenario Inventory

| Test ID | Scenario | Objective | Expected Result | Role | Execution Context | Source File | Primary Category | Execution Status | Conditional Skip | Known Defect Reference | Tags |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Not assigned | Authenticate Admin (parameterized case) | Exercise each generated case using its scenario data while preserving the original ID, role, inputs, and assertions. | Each generated case satisfies the assertions for its declared scenario data; an intercepted request does not imply persistence. | Admin | Authentication setup | tests/setup/auth.setup.ts | Authentication setup | Discovered; runtime verification pending | None found | None identified | None |
| Not assigned | Authenticate Branch Manager (parameterized case) | Exercise each generated case using its scenario data while preserving the original ID, role, inputs, and assertions. | Each generated case satisfies the assertions for its declared scenario data; an intercepted request does not imply persistence. | Branch Manager | Authentication setup | tests/setup/auth.setup.ts | Authentication setup | Discovered; runtime verification pending | None found | None identified | None |
| Not assigned | Authenticate Driver (parameterized case) | Exercise each generated case using its scenario data while preserving the original ID, role, inputs, and assertions. | Each generated case satisfies the assertions for its declared scenario data; an intercepted request does not imply persistence. | Driver | Authentication setup | tests/setup/auth.setup.ts | Authentication setup | Discovered; runtime verification pending | None found | None identified | None |
| Not assigned | Authenticate SuperAdmin (parameterized case) | Exercise each generated case using its scenario data while preserving the original ID, role, inputs, and assertions. | Each generated case satisfies the assertions for its declared scenario data; an intercepted request does not imply persistence. | SuperAdmin | Authentication setup | tests/setup/auth.setup.ts | Authentication setup | Discovered; runtime verification pending | None found | None identified | None |
<!-- END GENERATED INVENTORY -->

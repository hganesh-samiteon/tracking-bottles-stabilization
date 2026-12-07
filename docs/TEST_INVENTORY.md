# Test Inventory

Baseline: 108 discovered tests in 18 files. Refactored discovery: 108 discovered tests in 58 test files.

## Assets

| ID | Title | New path | Role | Status |
|---|---|---|---|---|
| - | Admin - inspect Add Asset form | tests/assets/single-cylinder/admin-inspect-add-asset-form.spec.ts | Admin | Migrated |
| - | Admin - inspect all Add Asset methods | tests/assets/single-cylinder/admin-inspect-all-add-asset-methods.spec.ts | Admin | Migrated |
| SC-MF | Mandatory and initial-state cylinder scenarios | tests/assets/single-cylinder/ | Admin | Migrated |
| SC-DT | Cylinder date behavior scenarios | tests/assets/single-cylinder/ | Admin | Migrated |
| SC-AT-01 | Inspect Single Cylinder Asset Templates | tests/assets/single-cylinder/template-integration/ | Admin | Migrated |
| SC-AT-02 | Verify Cylinder Asset Template auto-population | tests/assets/single-cylinder/template-integration/ | Admin | Migrated |
| SC-AT-03 | Switching between Cylinder Asset Templates | tests/assets/single-cylinder/template-integration/ | Admin | Migrated |
| SC-AT-04 | Editing template-populated Cylinder fields | tests/assets/single-cylinder/template-integration/ | Admin | Migrated |
| SC-AT-05 | Inspect Create Asset Template functionality | tests/assets/single-cylinder/template-integration/ | Admin | Migrated |
| SC-AT-05A | Verify Asset Template back navigation and state preservation | tests/assets/single-cylinder/template-integration/ | Admin | 1 passed in 10.0 seconds |

## Authentication and Dashboard

Authentication setup and login tests are under `tests/setup` and `tests/auth/login`. Dashboard coverage is under `tests/dashboard`.

## RBAC

RBAC CRUD coverage is separated under `tests/rbac/products`, `customers`, `vendors`, `trucks`, and `asset-address-transfer`. Cross-module matrix, API security and sidebar checks remain under `tests/rbac`.

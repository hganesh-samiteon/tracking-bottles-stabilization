# Tracking Bottles Playwright Automation

This repository contains Playwright automation for the Tracking Bottles application.

- Application: https://bighorn-bottling.vercel.app/
- Framework: Playwright Test
- Language: TypeScript
- Supported roles: SuperAdmin, Admin, Branch Manager, Driver
- Current module: Assets / Single Cylinder / Asset Template integration

## Folder structure

```text
tests/
  setup/auth.setup.ts
  auth/login/
  dashboard/
  assets/
    asset-list/
    assets.authenticated.spec.ts
    single-cylinder/
      template-integration/
  rbac/
    asset-address-transfer/
    customers/
    products/
    trucks/
    vendors/
  smoke/
pages/
helpers/
docs/
playwright/.auth/
playwright.config.ts
```

The `tests/setup` folder contains reusable authentication setup. Functional modules are separated under `tests`. `pages` contains Page Objects and `helpers/cylinder-form.helper.ts` contains extracted Single Cylinder helpers.

## Authentication

Authentication setup creates storage state for Admin, Branch Manager, Driver and SuperAdmin. Required environment variable names:

- `ADMIN_EMAIL`, `ADMIN_PASSWORD`
- `BRANCH_MANAGER_EMAIL`, `BRANCH_MANAGER_PASSWORD`
- `DRIVER_EMAIL`, `DRIVER_PASSWORD`
- `SUPER_ADMIN_EMAIL`, `SUPER_ADMIN_PASSWORD`

Storage state is written to `playwright/.auth/*.json` and excluded from Git. Do not log or commit credentials or tokens.

The Admin setup project is `admin-setup`. Additional setup projects are `branch-manager-setup`, `driver-setup`, and `super-admin-setup`. Functional tests use `chromium`. Authenticated Admin tests use `authenticated-admin` with the Admin storage state and depend on `admin-setup`.

Use `npm run test:setup:admin` to regenerate authentication state. Existing state can be reused with `npx playwright test --project=authenticated-admin --no-deps`. Genuine login tests remain under `tests/auth/login`.

## Running tests

PowerShell commands:

```powershell
npx playwright test --list
npx tsc --noEmit
npm run test:setup:admin
npx playwright test tests/auth/login/login.spec.ts --project=authentication
npx playwright test tests/auth/login/negative-login.spec.ts --project=authentication --grep "Invalid password"
npx playwright test tests/assets
npx playwright test tests/assets/single-cylinder
npx playwright test tests/assets/single-cylinder/template-integration
npx playwright test tests/rbac
npx playwright test --project=authenticated-admin
npx playwright test --project=chromium --headed
npx playwright show-report
```

Npm scripts are also available, including `npm run test:assets`, `npm run test:assets:cylinder`, `npm run test:assets:templates`, `npm run test:rbac`, `npm run test:auth`, and `npm run test:report`.

## Shared helpers

`helpers/cylinder-form.helper.ts` exports:

- `openAddAssetForm(page): Promise<Locator>` - opens the Assets Add Asset dialog.
- `getCylinderIdentifierFields(page)` - locates Serial Number and Barcode Number.
- `selectCylinderDropdown(page, placeholder, fieldName): Promise<string>` - opens and selects a dropdown option.
- `fillSingleCylinderForm(page, options?)` - fills a complete form and returns the dialog and data.
- `convertToApiDate(date)` - converts UI date to API date.
- `convertToUiDate(apiDate)` - converts API date to UI date.
- `validateCylinderTemplateFields(page, template)` - validates template dropdown and date values.
- `changeTemplateDropdown(page, index, fieldName)` - changes a template-populated dropdown.
- `CylinderAssetTemplate` - typed template API response shape.

## Test organization

### `tests/setup/`

- `auth.setup.ts` creates reusable Playwright storage state for Admin, Branch Manager, Driver and SuperAdmin.

### `tests/auth/login/`

Genuine login and login validation tests:

- `login-screen.spec.ts` verifies the login page elements.
- `login.spec.ts` verifies Branch Manager login.
- `negative-login.spec.ts` verifies invalid password, invalid email and empty credential behavior.
- `role-login.spec.ts` verifies login behavior for Branch Manager, Admin, Driver and SuperAdmin.

### `tests/dashboard/`

Dashboard coverage and role-specific dashboard behavior:

- `dashboard.spec.ts` verifies the Branch Manager dashboard loads correctly.
- `dashboard-inspect.spec.ts` inspects Branch Manager dashboard content.
- `driver-dashboard-scope.spec.ts` verifies the Driver warehouse scope baseline.

### `tests/assets/`

#### `asset-list/`

Asset list UI, API and RBAC coverage:

- `admin-inspect-assets-ui-and-api.spec.ts` inspects Assets controls, table structure and API responses.
- `admin-verify-asset-search-functionality.spec.ts` verifies Asset search behavior.
- `admin-verify-asset-pagination-and-inspect-filters.spec.ts` verifies pagination and filter controls.
- `admin-verify-asset-status-filter.spec.ts` verifies the Asset Status filter.
- `rolecase-role-verify-assets-rbac-permissions.spec.ts` verifies Assets permissions for Admin, Branch Manager and Driver.

#### `single-cylinder/`

Single Cylinder form discovery and validation:

- `admin-inspect-add-asset-form.spec.ts` inspects the Add Asset form.
- `admin-inspect-all-add-asset-methods.spec.ts` inspects available Add Asset methods.
- `admin-verify-single-cylinder-initial-form-state.spec.ts` verifies initial Single Cylinder fields.
- `admin-validate-empty-single-cylinder-submission.spec.ts` validates empty-form submission.
- `admin-inspect-single-cylinder-dropdown-options.spec.ts` inspects dropdown options.
- `admin-verify-cylinder-type-and-product-code-dependency.spec.ts` verifies Cylinder Type/Product Code dependencies.
- `admin-verify-product-code-reset-on-cylinder-type-change.spec.ts` verifies Product Code reset behavior.
- `admin-verify-serial-number-and-barcode-number-input-behavior.spec.ts` verifies identifier inputs.
- `admin-inspect-single-cylinder-date-input-behavior.spec.ts` investigates date input behavior.
- `admin-investigate-single-cylinder-date-business-rules.spec.ts` verifies date business-rule observations.
- `admin-verify-complete-single-cylinder-form-population.spec.ts` verifies complete form population.
- `admin-inspect-single-cylinder-creation-api-payload.spec.ts` inspects the blocked Cylinder creation payload.
- `admin-validate-single-cylinder-creation-api-payload.spec.ts` validates the creation payload contract.
- `admin-validate-mandatory-cylinder-field-scenario-field.spec.ts` contains mandatory text and date field scenarios.
- `admin-validate-untouched-cylinder-date-scenario-field.spec.ts` validates untouched date scenarios.
- `admin-investigate-automatic-retest-due-date-calculation.spec.ts` investigates automatic Retest Due Date behavior.
- `admin-validate-invalid-cylinder-date-submission-scenario-scenario.spec.ts` contains invalid date combinations.
- `admin-validate-mandatory-cylinder-dropdown-branch.spec.ts` validates a missing Branch.
- `admin-validate-mandatory-cylinder-dropdown-scenario-field.spec.ts` contains mandatory dropdown scenarios.

#### `single-cylinder/template-integration/`

Asset Template discovery, population and navigation coverage:

- `admin-inspect-single-cylinder-asset-templates.spec.ts` inspects template discovery and available templates.
- `admin-verify-cylinder-asset-template-auto-population.spec.ts` verifies template field auto-population.
- `admin-verify-switching-between-cylinder-asset-templates.spec.ts` verifies switching between templates.
- `admin-verify-editing-template-populated-cylinder-fields.spec.ts` verifies changes to template-populated fields.
- `admin-inspect-create-asset-template-functionality.spec.ts` inspects template creation functionality.
- `admin-verify-asset-template-back-navigation-and-state-preservation.spec.ts` verifies back navigation and state preservation.

#### `tests/assets/`

- `assets.authenticated.spec.ts` uses the reusable Admin storage state and contains authenticated Assets access and Asset Status filter scenarios.

### `tests/rbac/`

#### `asset-address-transfer/`

- `admin-inspect-asset-address-transfer.spec.ts` inspects Address Transfer functionality.
- `admin-inspect-asset-address-transfer-table.spec.ts` inspects its table structure and UI.

#### `customers/`

- `admin-inspect-customers-ui-and-api.spec.ts` inspects Customer UI and API behavior.
- `driver-verify-customers-read-only-ui.spec.ts` verifies Driver read-only Customers access.

#### `products/`

- `admin-discover-products-api-requests.spec.ts` discovers Products API requests.
- `admin-inspect-products-table-structure.spec.ts` inspects the Products table.
- `admin-inspect-products-ui-actions.spec.ts` inspects Products UI actions.
- `driver-verify-products-crud-permissions.spec.ts` verifies Driver Products permissions.
- `driver-verify-products-read-only-ui.spec.ts` verifies Driver read-only UI behavior.

#### `trucks/`

- `admin-inspect-trucks-ui-and-api.spec.ts` inspects Truck UI and API behavior.
- `rolecase-role-verify-trucks-access-and-create-permission-3.spec.ts` verifies Truck access, row actions and status-update permissions for each role.

#### `vendors/`

- `admin-inspect-vendors-ui-and-api.spec.ts` inspects Vendor UI and API behavior.
- `driver-verify-vendors-read-access.spec.ts` verifies Driver Vendor read access.

#### `tests/rbac/`

- `rbac-api-security.spec.ts` inspects protected APIs, Reports access and warehouse filtering.
- `rbac-inspect.spec.ts` extracts and reports the SuperAdmin/Admin RBAC permission matrix.
- `rbac-sidebar.spec.ts` inspects role-specific sidebar navigation and direct restricted-page access.

### `tests/smoke/`

- `app-smoke.spec.ts` verifies that the application loads.
- `env-check.spec.ts` verifies test credentials are configured.
- `example.spec.ts` contains framework example tests.

See [docs/TEST_INVENTORY.md](docs/TEST_INVENTORY.md), [docs/KNOWN_ISSUES.md](docs/KNOWN_ISSUES.md), and [docs/REFACTORING_REPORT.md](docs/REFACTORING_REPORT.md).

## Stabilization checkpoint FS-02

`npm test` now lists tests without executing them as a temporary safety default. Use `npm run test:setup:admin` only when an approved live login is needed. `npm run test:authenticated-admin` and `npm run test:assets:cylinder` reuse existing state with `--no-deps`; expired state must be regenerated explicitly. Legacy functional tests still log in manually. Do not run unfiltered `npx playwright test` against the live application. The Driver truck-selection helper and Products POST probe require review before regression execution. CI is temporarily static-only. See docs/STABILIZATION_REPORT.md.

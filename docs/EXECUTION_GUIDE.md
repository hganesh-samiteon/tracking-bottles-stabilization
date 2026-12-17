# Tracking Bottles — Playwright Execution Guide

PowerShell quick reference for the post-refactoring framework. Project names and discovery counts are based on the supplied stabilization ZIP (583 executions, 163 source files). Counts are scheduled tests, not guaranteed passes. Commands below were checked against the archived configuration and inventory, not executed here.

## 1. Preparation

```powershell
cd "C:\Users\samiteon\Downloads\tracking-bottles-stabilization"
npm run typecheck
npm run test:list
```

Run `npm ci` and `npx playwright install --with-deps` if setting up dependencies on a new supported machine. Keep `.env` and `playwright/.auth/` private. Use valid saved authentication states for commands containing `--no-deps`. Confirm the approved Driver test truck is available before authentication setup.

### HTML reports

Run one command at a time. Every live command uses headed mode, one worker, terminal output and HTML reporting. `PLAYWRIGHT_HTML_OPEN=never` prevents the reporter from starting a server automatically before the explicit `show-report` command. The semicolon opens the report even when tests fail. The report displays passed, failed, flaky and skipped tests, and available failure attachments. Press Ctrl+C to stop the report server before the next run.

```powershell
$env:PLAYWRIGHT_HTML_OPEN = "never"
```

**Data safety:** Run only against the approved test environment, with existing mutation interception intact. Review legacy inspection tests before execution; do not permit actual create/update/delete, final upload or synchronization actions. Preview requests must be specifically approved. Avoid repeated login attempts if rate limited. Archive reports and failure evidence before subsequent runs overwrite them.

## 2. Authentication and smoke

### Generate all four authentication states (4 tests)

```powershell
npx playwright test --project=admin-setup --project=branch-manager-setup --project=driver-setup --project=super-admin-setup --headed --workers=1 --reporter=list,html; npx playwright show-report
```

### Login validation (9 tests)

```powershell
npx playwright test --project=authentication --headed --workers=1 --reporter=list,html; npx playwright show-report
```

### Smoke (three smoke folder tests and Branch Manager dashboard inspection) (4 tests)

```powershell
npx playwright test tests/smoke tests/dashboard/dashboard-inspect.spec.ts --project=chromium --no-deps --headed --workers=1 --reporter=list,html; npx playwright show-report
```

## 3. Assets

### Single Cylinder (41 tests)

```powershell
npx playwright test --project=authenticated-single-cylinder --no-deps --headed --workers=1 --reporter=list,html; npx playwright show-report
```

### Pallet (41 tests)

```powershell
npx playwright test --project=authenticated-pallet --no-deps --headed --workers=1 --reporter=list,html; npx playwright show-report
```

### Bulk Upload (56 tests)

```powershell
npx playwright test --project=authenticated-bulk-upload --no-deps --headed --workers=1 --reporter=list,html; npx playwright show-report
```

### Single Cylinder template integration (9 tests)

```powershell
npx playwright test tests/assets/single-cylinder/template-integration --project=authenticated-single-cylinder --no-deps --headed --workers=1 --reporter=list,html; npx playwright show-report
```

### Asset List — targeted functional scenarios (54 tests)

```powershell
npx playwright test tests/assets --grep "AL-(EX|ED|BC|FL)-\d{2}" --project=authenticated-admin --no-deps --headed --workers=1 --reporter=list,html; npx playwright show-report
```

### Asset List — Filters and pagination (24 tests)

```powershell
npx playwright test tests/assets --grep "AL-FL-\d{2}" --project=authenticated-admin --no-deps --headed --workers=1 --reporter=list,html; npx playwright show-report
```

### Asset List — Edit Asset (18 tests)

```powershell
npx playwright test tests/assets --grep "AL-ED-\d{2}" --project=authenticated-admin --no-deps --headed --workers=1 --reporter=list,html; npx playwright show-report
```

### Asset List — Barcode (6 tests)

```powershell
npx playwright test tests/assets --grep "AL-BC-\d{2}" --project=authenticated-admin --no-deps --headed --workers=1 --reporter=list,html; npx playwright show-report
```

### Asset List — Excel Export (6 tests)

```powershell
npx playwright test tests/assets --grep "AL-EX-\d{2}" --project=authenticated-admin --no-deps --headed --workers=1 --reporter=list,html; npx playwright show-report
```

### Asset List — remaining Admin inspections and status filters (14 tests)

```powershell
npx playwright test tests/assets/admin-inspect-asset-barcode.authenticated.spec.ts tests/assets/admin-inspect-asset-edit-form.authenticated.spec.ts tests/assets/admin-inspect-asset-export.authenticated.spec.ts tests/assets/admin-inspect-asset-list-filters.authenticated.spec.ts tests/assets/assets.authenticated.spec.ts --project=authenticated-admin --no-deps --headed --workers=1 --reporter=list,html; npx playwright show-report
```

### Asset List — legacy and role permissions (7 tests)

```powershell
npx playwright test tests/assets/asset-list --project=chromium --no-deps --headed --workers=1 --reporter=list,html; npx playwright show-report
```

### Asset Templates (17 tests)

```powershell
npx playwright test tests/assets/templates --project=authenticated-admin --no-deps --headed --workers=1 --reporter=list,html; npx playwright show-report
```

### Asset Specifications (15 tests)

```powershell
npx playwright test tests/assets/specifications --project=authenticated-admin --no-deps --headed --workers=1 --reporter=list,html; npx playwright show-report
```

### Asset Classification (15 tests)

```powershell
npx playwright test tests/assets/classification --project=authenticated-admin --no-deps --headed --workers=1 --reporter=list,html; npx playwright show-report
```

### All Assets — all four applicable Admin projects and legacy chromium tests (260 tests)

```powershell
npx playwright test tests/assets --project=authenticated-admin --project=authenticated-single-cylinder --project=authenticated-pallet --project=authenticated-bulk-upload --project=chromium --no-deps --headed --workers=1 --reporter=list,html; npx playwright show-report
```

## 4. Other modules

### Orders (43 tests)

```powershell
npx playwright test tests/orders --project=authenticated-admin --no-deps --headed --workers=1 --reporter=list,html; npx playwright show-report
```

### Returns (26 tests)

```powershell
npx playwright test tests/returns --project=authenticated-admin --no-deps --headed --workers=1 --reporter=list,html; npx playwright show-report
```

### Products (19 tests)

```powershell
npx playwright test tests/products --project=authenticated-admin --no-deps --headed --workers=1 --reporter=list,html; npx playwright show-report
```

### Customers (19 tests)

```powershell
npx playwright test tests/customers --project=authenticated-admin --no-deps --headed --workers=1 --reporter=list,html; npx playwright show-report
```

### Vendors (17 tests)

```powershell
npx playwright test tests/vendors --project=authenticated-admin --no-deps --headed --workers=1 --reporter=list,html; npx playwright show-report
```

### Trucks (29 tests)

```powershell
npx playwright test tests/trucks --project=authenticated-admin --no-deps --headed --workers=1 --reporter=list,html; npx playwright show-report
```

### Warehouses (17 tests)

```powershell
npx playwright test tests/warehouses --project=authenticated-admin --no-deps --headed --workers=1 --reporter=list,html; npx playwright show-report
```

### Rental Rates (15 tests)

```powershell
npx playwright test tests/rental-rates --project=authenticated-admin --no-deps --headed --workers=1 --reporter=list,html; npx playwright show-report
```

### Users (21 tests)

```powershell
npx playwright test tests/users --project=authenticated-admin --no-deps --headed --workers=1 --reporter=list,html; npx playwright show-report
```

### Roles (17 tests)

```powershell
npx playwright test tests/roles --project=authenticated-admin --no-deps --headed --workers=1 --reporter=list,html; npx playwright show-report
```

### Reports (24 tests)

```powershell
npx playwright test tests/reports --project=authenticated-admin --no-deps --headed --workers=1 --reporter=list,html; npx playwright show-report
```

### Dashboard — all applicable roles (11 tests)

```powershell
npx playwright test tests/dashboard --project=authenticated-admin --project=chromium --no-deps --headed --workers=1 --reporter=list,html; npx playwright show-report
```

### RBAC (42 tests)

```powershell
npx playwright test tests/rbac --project=chromium --no-deps --headed --workers=1 --reporter=list,html; npx playwright show-report
```

### Diagnostics (separate from functional tests) (5 tests)

```powershell
npx playwright test --project=diagnostics --no-deps --headed --workers=1 --reporter=list,html; npx playwright show-report
```

### Framework examples (2 tests)

```powershell
npx playwright test --project=framework-examples --headed --workers=1 --reporter=list,html; npx playwright show-report
```

## 5. Combined regression batches

### Asset Configuration (47 tests)

```powershell
npx playwright test tests/assets/templates tests/assets/specifications tests/assets/classification --project=authenticated-admin --no-deps --headed --workers=1 --reporter=list,html; npx playwright show-report
```

### Orders and Returns (69 tests)

```powershell
npx playwright test tests/orders tests/returns --project=authenticated-admin --no-deps --headed --workers=1 --reporter=list,html; npx playwright show-report
```

### Products, Customers and Vendors (55 tests)

```powershell
npx playwright test tests/products tests/customers tests/vendors --project=authenticated-admin --no-deps --headed --workers=1 --reporter=list,html; npx playwright show-report
```

### Trucks, Warehouses and Rental Rates (61 tests)

```powershell
npx playwright test tests/trucks tests/warehouses tests/rental-rates --project=authenticated-admin --no-deps --headed --workers=1 --reporter=list,html; npx playwright show-report
```

### Users and Roles (38 tests)

```powershell
npx playwright test tests/users tests/roles --project=authenticated-admin --no-deps --headed --workers=1 --reporter=list,html; npx playwright show-report
```

### Reports and Admin Dashboard (32 tests)

```powershell
npx playwright test tests/reports tests/dashboard --project=authenticated-admin --no-deps --headed --workers=1 --reporter=list,html; npx playwright show-report
```

## 6. Role and full-suite commands

Role aliases below are existing package scripts. The Admin dedicated projects do not include all shared Admin tests; shared role commands filter test titles and may omit scenarios whose titles lack the role name. Use inventory for exact role coverage.

### admin

```powershell
npm run test:role:admin -- --no-deps --headed --workers=1 --reporter=list,html; npx playwright show-report
```

### admin:shared

```powershell
npm run test:role:admin:shared -- --no-deps --headed --workers=1 --reporter=list,html; npx playwright show-report
```

### superadmin

```powershell
npm run test:role:superadmin -- --no-deps --headed --workers=1 --reporter=list,html; npx playwright show-report
```

### branch-manager

```powershell
npm run test:role:branch-manager -- --no-deps --headed --workers=1 --reporter=list,html; npx playwright show-report
```

### driver

```powershell
npm run test:role:driver -- --no-deps --headed --workers=1 --reporter=list,html; npx playwright show-report
```

The functional alias includes the chromium smoke tests; it excludes authentication, setup (with `--no-deps`), diagnostics and examples. Review network safety first.

```powershell
npm run test:functional -- --no-deps --headed --workers=1 --reporter=list,html; npx playwright show-report
```

### Full suite (583 tests)

**Caution:** This includes setup and login tests, which may trigger rate limiting, plus diagnostics and legacy inspection scenarios. Prefer module batches unless the entire suite has been reviewed for data safety.

```powershell
npx playwright test --headed --workers=1 --reporter=list,html; npx playwright show-report
```

## 7. Targeted execution and troubleshooting

### Single test ID

```powershell
npx playwright test --grep "ORD-15" --project=authenticated-admin --no-deps --headed --workers=1 --reporter=list,html; npx playwright show-report
```

### Multiple test IDs

```powershell
npx playwright test --grep "AT-10|AT-14|RET-23" --project=authenticated-admin --no-deps --headed --workers=1 --reporter=list,html; npx playwright show-report
```

### Rerun last failed tests (only if previous run used the same safe scope)

```powershell
npx playwright test --last-failed --project=authenticated-admin --no-deps --headed --workers=1 --reporter=list,html; npx playwright show-report
```

`--last-failed` refers to the last run recorded by Playwright, not all historical regression failures. Adjust the project selector to match the original batch.

### List tests without running

```powershell
npx playwright test tests/orders --project=authenticated-admin --no-deps --list
```

### Open existing report

```powershell
npx playwright show-report
```

### UI mode (select tests manually)

```powershell
npx playwright test --ui --workers=1
```

### Save terminal log and HTML report

```powershell
npx playwright test tests/orders --project=authenticated-admin --no-deps --headed --workers=1 --reporter=list,html 2>&1 | Tee-Object -FilePath "orders-results.txt"; npx playwright show-report
```

### Preserve a separate HTML report for each module

```powershell
$env:PLAYWRIGHT_HTML_OUTPUT_DIR = "reports/orders"
npx playwright test tests/orders --project=authenticated-admin --no-deps --headed --workers=1 --reporter=list,html; npx playwright show-report reports/orders
Remove-Item Env:PLAYWRIGHT_HTML_OUTPUT_DIR -ErrorAction SilentlyContinue
```

After stopping the report server, the final line restores the default output folder. Keep generated reports, logs and test artifacts out of Git; they may contain sensitive application data.

## 8. Command reference

| Argument | Purpose |
|---|---|
| `--project` | Select configured project |
| `--no-deps` | Reuse saved states without rerunning setup dependencies |
| `--headed` | Display browser |
| `--workers=1` | Sequential execution |
| `--reporter=list,html` | Terminal results and HTML report |
| `--grep` | Filter by test title or ID (regex) |
| `--list` | Discover only |
| `--last-failed` | Select failures from last recorded run |
| `Tee-Object` | Save terminal output while displaying it |
| `;` | Run next command even after a test failure |
| `show-report` | Serve and open HTML report |

**Note:** `npm test` in this repository performs typechecking and discovery only. It does not execute browser tests. Known application defect assertions should remain intact; a failing regression is not automatically an automation defect.

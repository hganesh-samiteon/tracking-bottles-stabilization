# Tracking Bottles Playwright Automation

Playwright Test automation for the Tracking Bottles web application. The suite is written in TypeScript and targets the deployed application configured as `baseURL` in [`playwright.config.ts`](./playwright.config.ts).

## Technology and architecture

- Playwright Test 1.65+ and TypeScript strict mode, including unused-local and unused-parameter checks.
- Page Objects in `pages/` for reusable page-specific locators and actions.
- Shared workflows, API capture, payload assertions, mutation protection, and data helpers in `helpers/`.
- Excel workbooks and other test data in `fixtures/`.
- Role-specific storage state in `playwright/.auth/` (generated locally and not committed).
- Playwright projects in `playwright.config.ts` separate authentication setup, role-authenticated features, diagnostics, login tests, and framework examples.

```text
tests/
  setup/                         # Four role authentication setup cases
  auth/login/                    # Login and unauthenticated behavior
  assets/
    asset-list/ classification/ bulk-upload/
    pallet/ single-cylinder/ specifications/ templates/
  dashboard/ customers/ orders/ products/
  rental-rates/ reports/ returns/ roles/ trucks/ users/ vendors/ warehouses/
  rbac/                          # Role access and API authorization
  diagnostics/                   # Read-only diagnostics by module
  smoke/                         # Application readiness and Driver-session checks
pages/
helpers/
fixtures/
docs/
playwright.config.ts
```

Mixed inspection/functional specs remain with their feature. Only isolated read-only diagnostic specs belong under `tests/diagnostics/`.

## Install and configure

Requirements: Node.js LTS, npm, and the Chromium browser used by the configured projects.

```powershell
npm ci
npx playwright install chromium
Copy-Item .env.example .env
```

Set values in `.env`; do not commit credentials or storage state:

| Variables | Purpose |
|---|---|
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Admin authentication setup |
| `BRANCH_MANAGER_EMAIL`, `BRANCH_MANAGER_PASSWORD` | Branch Manager authentication setup |
| `DRIVER_EMAIL`, `DRIVER_PASSWORD` | Driver authentication setup |
| `SUPER_ADMIN_EMAIL`, `SUPER_ADMIN_PASSWORD` | SuperAdmin authentication setup |
| `TEST_EMAIL`, `TEST_PASSWORD` | Shared login scenarios |
| `DRIVER_TEST_TRUCK` | Approved automation truck used if Driver setup presents truck selection |
| `CI` | Enables configured CI retries and `forbidOnly` when set to `1` |

`DRIVER_TEST_TRUCK` must name an approved, currently available truck. The setup helper checks that it is available before selection. Authentication setup writes local states to `playwright/.auth/`; role projects depend on the appropriate setup projects.

Generate all role states interactively:

```powershell
npm run test:setup:roles -- --headed --workers=1
```

The Admin-only setup is `npm run test:setup:admin -- --headed --workers=1`. Do not paste credentials into source files, command history, reports, or issue comments.

## Execution and discovery

Local interactive test examples use `--headed --workers=1`. These commands execute tests against the configured application; they are not static checks.

### Static check and standard suites

```powershell
npm test
npm run test:list
npm run test:inventory
npm run test:functional -- --headed --workers=1
npm run test:smoke -- --headed --workers=1
npm run test:rbac -- --headed --workers=1
npm run test:diagnostics -- --headed --workers=1
npm run test:auth -- --headed --workers=1
npm run test:examples -- --headed --workers=1
```

`npm test` is a safe, static default: it runs TypeScript typechecking and complete test discovery; it does not contact the application. `test:list` is discovery only, and `test:inventory` regenerates documentation.

`test:functional` is the complete functional regression command. It selects the `chromium`, `authenticated-admin`, `authenticated-single-cylinder`, `authenticated-pallet`, and `authenticated-bulk-upload` projects. It includes the four Smoke-category executions because the shared Chromium project matches them; diagnostics, authentication tests, and framework examples are excluded. Its 563 feature executions use four authentication setup executions as project dependencies (567 discovered executions including setup). It does not silently select the dedicated diagnostics or framework-example projects.

`test:smoke` selects all four Smoke-category scenarios: three under `tests/smoke/` and the tagged Branch Manager dashboard scenario. Because it uses the `chromium` project, Playwright also runs that project's four role setup dependencies.

### Role-specific suites

| Role | Interactive command |
|---|---|
| Admin-authenticated feature projects | `npm run test:role:admin -- --headed --workers=1` |
| Admin role cases in shared project | `npm run test:role:admin:shared -- --headed --workers=1` |
| SuperAdmin | `npm run test:role:superadmin -- --headed --workers=1` |
| Branch Manager | `npm run test:role:branch-manager -- --headed --workers=1` |
| Driver | `npm run test:role:driver -- --headed --workers=1` |

The dedicated Admin feature projects depend on Admin setup. The shared `chromium` role commands depend on all four setup projects; Driver setup also validates `DRIVER_TEST_TRUCK` availability. Some multi-role tests are parameterized; generated titles identify their role case.

### Module-specific suites

| Module | Interactive command |
|---|---|
| Dashboard | `npm run test:dashboard -- --headed --workers=1` |
| Assets | `npm run test:assets -- --headed --workers=1` |
| Asset List | `npm run test:assets:asset-list -- --headed --workers=1` |
| Asset Classification | `npm run test:assets:classification -- --headed --workers=1` |
| Asset Bulk Upload | `npm run test:assets:bulk-upload -- --headed --workers=1` |
| Pallet | `npm run test:assets:pallet -- --headed --workers=1` |
| Single Cylinder | `npm run test:assets:cylinder -- --headed --workers=1` |
| Single Cylinder template integration | `npm run test:assets:cylinder:templates -- --headed --workers=1` |
| Asset Specifications | `npm run test:assets:specifications -- --headed --workers=1` |
| Asset Templates | `npm run test:assets:templates -- --headed --workers=1` |
| RBAC | `npm run test:rbac -- --headed --workers=1` |
| Customers | `npm run test:customers -- --headed --workers=1` |
| Orders | `npm run test:orders -- --headed --workers=1` |
| Products | `npm run test:products -- --headed --workers=1` |
| Rental Rates | `npm run test:rental-rates -- --headed --workers=1` |
| Reports | `npm run test:reports -- --headed --workers=1` |
| Returns | `npm run test:returns -- --headed --workers=1` |
| Roles | `npm run test:roles -- --headed --workers=1` |
| Trucks | `npm run test:trucks -- --headed --workers=1` |
| Users | `npm run test:users -- --headed --workers=1` |
| Vendors | `npm run test:vendors -- --headed --workers=1` |
| Warehouses | `npm run test:warehouses -- --headed --workers=1` |

The Single Cylinder and Single Cylinder template-integration scripts use `--no-deps`; run `npm run test:setup:admin -- --headed --workers=1` first if the Admin state is missing. Pallet and Bulk Upload project scripts include their configured Admin setup dependency.

### Static checks, inventory, and reports

```powershell
npm test
npm run typecheck
npm run test:list
npm run test:inventory
npm run test:functional -- --headed --workers=1 --reporter=html
npm run test:report
```

`npm test` runs only typechecking and test discovery. `test:list` does not execute tests. `test:inventory` regenerates `docs/test-inventory.json`, `docs/TEST_INVENTORY.md`, and role/module scenario tables; it does not run application tests. Runtime test commands use Playwright's configured HTML reporter; `test:report` opens a report from a previous runtime test execution, not from discovery.

The primary inventory categories are mutually exclusive: Functional, Diagnostic, Smoke, Authentication, Authentication setup, and Framework example. Smoke is separate from other functional cases. The discovery baseline is 583 project executions; discovery is not evidence that a test passed.

## Test authoring conventions

- Keep tests under the matching `tests/<module>/` folder and preserve the applicable Playwright project.
- Use the repository's existing test IDs in titles (for example `RBAC-01` or `AL-ED-13`); do not reuse IDs.
- Put a JSDoc block immediately above each test declaration. State its ID (or parameterized ID source), actual role, module, objective, key actions, expected assertion, and data-safety limits.
- For parameterized cases, document the shared flow and the data table's scenario-specific IDs/roles. Each generated title should identify its case.
- Use native Playwright tags only when they accurately describe the scenario and role. Do not assign a single role to a multi-role file.
- Use existing fixtures, Page Objects, API helpers, and data-safety helpers; avoid duplicated setup and fixed waits when a reliable readiness condition exists.
- `npm run test:comments` refreshes generated JSDoc; review its diff to preserve scenario-specific explanations.
- Run `npm run typecheck` and `npm run test:list`; update documentation/inventory with `npm run test:inventory`. Do not claim runtime success from discovery or typechecking.

## Data safety, defects, and limitations

Write-sensitive tests must preserve their network route protections. Captured requests and asserted payloads are not successful persistent changes. Bulk Upload permits only the explicitly matched preview request; other writes remain blocked and the final Upload action is not submitted. Mapbox telemetry handling is restricted to the exact `https://events.mapbox.com/events/v2` POST. Do not weaken these protections.

Known defect reports, observed test behavior, requirement clarifications, and conditional skips are tracked separately in [`docs/KNOWN_DEFECTS.md`](./docs/KNOWN_DEFECTS.md). Runtime verification after the refactoring batches remains pending; the 583 discovered executions must not be described as passed.

Local dependencies, credentials, authentication state, Playwright reports/results, and temporary execution logs are ignored by Git. `.env.example` is the trackable environment template; never commit populated credentials or generated runtime evidence.

## CI

The current [GitHub Actions workflow](./.github/workflows/playwright.yml) runs on pushes and pull requests targeting `main` or `master`. It installs dependencies, then runs `npm run typecheck && npm run test:list`. It does not install browsers, access the application, run live regression, or upload reports. The workflow uses read-only repository permissions and no application credentials. CI sets retries and `forbidOnly` through `CI`.

## Documentation

### Role documentation

- [Role documentation index](./docs/roles/README.md)
- [Admin](./docs/roles/ADMIN.md)
- [SuperAdmin](./docs/roles/SUPERADMIN.md)
- [Branch Manager](./docs/roles/BRANCH_MANAGER.md)
- [Driver](./docs/roles/DRIVER.md)

### Module and submodule documentation

- [Assets](./docs/modules/assets.md)
- [Asset List](./docs/modules/assets-asset-list.md)
- [Asset Bulk Upload](./docs/modules/assets-bulk-upload.md)
- [Asset Classification](./docs/modules/assets-classification.md)
- [Pallet](./docs/modules/assets-pallet.md)
- [Single Cylinder](./docs/modules/assets-single-cylinder.md)
- [Asset Specifications](./docs/modules/assets-specifications.md)
- [Asset Templates](./docs/modules/assets-templates.md)
- [Authentication](./docs/modules/authentication.md)
- [Authentication Setup](./docs/modules/authentication-setup.md)
- [Customers](./docs/modules/customers.md)
- [Dashboard](./docs/modules/dashboard.md)
- [Framework Examples](./docs/modules/framework-examples.md)
- [Orders](./docs/modules/orders.md)
- [Products](./docs/modules/products.md)
- [RBAC](./docs/modules/rbac.md)
- [Rental Rates](./docs/modules/rental-rates.md)
- [Reports](./docs/modules/reports.md)
- [Returns](./docs/modules/returns.md)
- [Roles](./docs/modules/roles.md)
- [Smoke](./docs/modules/smoke.md)
- [Trucks](./docs/modules/trucks.md)
- [Users](./docs/modules/users.md)
- [Vendors](./docs/modules/vendors.md)
- [Warehouses](./docs/modules/warehouses.md)

Other authoritative references: [Master inventory](./docs/TEST_INVENTORY.md), [RBAC evidence matrix](./docs/RBAC_MATRIX.md), and [refactoring log](./docs/REFACTORING_LOG.md).

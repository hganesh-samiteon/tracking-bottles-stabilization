import { test, expect} from "@playwright/test";
import { assertNames, firstTemplate, headers, names, openTemplates, protectAssetEditRequests, selectKind, templateRow } from "../../../helpers/asset-template.helper";

test.use({ serviceWorkers: "block" });
test.describe.configure({ timeout: 90000 });

/**
 * Test ID: AT-01
 * Role: Admin
 * Module: Asset Templates
 * Objective: Verify the Asset Templates screen is accessible with required controls.
 * Steps: Navigate to Asset Templates and inspect the search, filter and Add action.
 * Expected Result: The screen and controls are visible.
 * Data Safety: Read-only; network writes are blocked.
 * Known Defect: None identified
 */
test("Admin - AT-01 - Template screen access", async ({ page }) => {
  const writes = await protectAssetEditRequests(page);
  const s = await openTemplates(page);
  expect(new URL(page.url()).searchParams.get("view")).toBe("Asset Templates");
  await expect(s.search).toBeVisible();
  await expect(s.filter).toBeEnabled();
  await expect(
    s.main.getByRole("button", { name: "Add Asset Template", exact: true }),
  ).toBeEnabled();
  expect(writes).toHaveLength(0);
});

/**
 * Test ID: AT-02
 * Role: Admin
 * Module: Asset Templates
 * Objective: Verify the Asset Templates table headers and action controls.
 * Steps: Open the templates screen and inspect table headers and row actions.
 * Expected Result: The expected headers and actions are present.
 * Data Safety: Read-only; network writes are blocked.
 * Known Defect: None identified
 */
test("Admin - AT-02 - Table headers and actions", async ({ page }) => {
  const writes = await protectAssetEditRequests(page);
  const s = await openTemplates(page);
  await expect(s.table.getByRole("columnheader")).toHaveText(headers);
  expect(s.items.length).toBeGreaterThan(0);
  for (const row of await s.rows.all()) {
    await expect(row.getByRole("cell")).toHaveCount(10);
    await expect(
      row.locator("button:has(svg.lucide-pencil-line)"),
    ).toBeEnabled();
    await expect(row.locator("button:has(svg.lucide-trash-2)")).toBeEnabled();
  }
  expect(writes).toHaveLength(0);
});

/**
 * Test ID: AT-03
 * Role: Admin
 * Module: Asset Templates
 * Objective: Verify Asset Template API data matches rendered table rows.
 * Steps: Capture the templates API response and compare it with table rows.
 * Expected Result: The API list and table contain consistent template records.
 * Data Safety: Read-only; network writes are blocked.
 * Known Defect: None identified
 */
test("Admin - AT-03 - API and table consistency", async ({ page }) => {
  const writes = await protectAssetEditRequests(page);
  const s = await openTemplates(page);
  expect(s.items.length).toBeGreaterThan(0);
  expect(new Set(s.items.map((t) => t.id)).size).toBe(s.items.length);
  for (const t of s.items) {
    const row = templateRow(page, t.name);
    await expect(row).toHaveCount(1);
    const cells = row.getByRole("cell");
    const expected = [
      t.name,
      t.isPallet ? "Pallet" : "Cylinder",
      t.assetType.name,
      t.product?.skuCode ?? t.modelNo,
      t.manufacturer.name,
      t.valve?.name,
      t.capacity?.name,
    ];
    for (const [i, v] of expected.entries())
      if (v != null) await expect(cells.nth(i)).toHaveText(v);
    if (t.mfgDate) {
      const d = new Date(t.mfgDate.slice(0, 10) + "T00:00:00Z");
      const date = `${d.toLocaleString("en-US", { month: "short", timeZone: "UTC" })} ${d.getUTCDate()} ${d.getUTCFullYear()}`;
      await expect(cells.nth(7)).toHaveText(date);
    }
    await expect(cells.nth(8)).toHaveText(t.active ? "Active" : "Inactive");
  }
  expect(writes).toHaveLength(0);
});

/**
 * Test ID: AT-04
 * Role: Admin
 * Module: Asset Templates
 * Objective: Verify template-name search.
 * Steps: Enter a valid template name and verify the matching row.
 * Expected Result: Only the matching template is displayed.
 * Data Safety: Read-only; network writes are blocked.
 * Known Defect: None identified
 */
test("Admin - AT-04 - Search template name", async ({ page }) => {
  const writes = await protectAssetEditRequests(page);
  const s = await openTemplates(page);
  const item = firstTemplate(s.items);
  await s.search.fill(item.name);
  await expect(templateRow(page, item.name)).toBeVisible();
  await expect
    .poll(async () =>
      (await s.rows.allTextContents()).every((x) =>
        x.toLowerCase().includes(item.name.toLowerCase()),
      ),
    )
    .toBe(true);
  expect(writes).toHaveLength(0);
});

/**
 * Test ID: AT-05
 * Role: Admin
 * Module: Asset Templates
 * Objective: Verify invalid template search behavior.
 * Steps: Enter a name that cannot match a template.
 * Expected Result: The result is empty and the UI reports the search result correctly.
 * Data Safety: Read-only; network writes are blocked.
 * Known Defect: None identified
 */
test("Admin - AT-05 - Invalid search", async ({ page }) => {
  const writes = await protectAssetEditRequests(page);
  const s = await openTemplates(page);
  await s.search.fill(`NO-MATCH-${Date.now()}`);
  await expect(s.rows).toHaveCount(0);
  console.log(await s.main.ariaSnapshot());
  expect(writes).toHaveLength(0);
});

/**
 * Test ID: AT-06
 * Role: Admin
 * Module: Asset Templates
 * Objective: Verify clearing template search restores the list.
 * Steps: Search for a template, clear the search and compare all rows.
 * Expected Result: The complete template list is restored.
 * Data Safety: Read-only; network writes are blocked.
 * Known Defect: None identified
 */
test("Admin - AT-06 - Clear search", async ({ page }) => {
  const writes = await protectAssetEditRequests(page);
  const s = await openTemplates(page);
  await s.search.fill(`NO-MATCH-${Date.now()}`);
  await expect(s.rows).toHaveCount(0);
  await s.search.clear();
  await assertNames(s.rows, names(s.items));
  expect(writes).toHaveLength(0);
});
/**
 * Test ID: AT-07, AT-08
 * Role: Admin
 * Module: Asset Templates
 * Objective: Verify Cylinder and Pallet template-kind filtering.
 * Steps: Apply each kind filter and compare the displayed template rows with the API/template list.
 * Expected Result: AT-07 displays Cylinder/Bottle templates and AT-08 displays Pallet templates; no writes occur.
 * Data Safety: Read-only; network writes are blocked.
 * Known Defect: None identified
 */
for (const [id, kind] of [
  ["AT-07", "Cylinder"],
  ["AT-08", "Pallet"],
] as const) {

/**
 * Test ID: Each scenario's original ID appears in its generated title and source data
 * Role: Admin
 * Module: Asset Templates
 * Objective: Exercise each generated case using its scenario data while preserving the original ID, role, inputs, and assertions.
 * Steps: Apply each scenario data record's role, identifier, description, and inputs to the shared test flow.
 * Expected Result: Each generated case satisfies the assertions for its declared scenario data; an intercepted request does not imply persistence.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
  test(`Admin - ${id} - ${kind} filter`, async ({ page }) => {
    const writes = await protectAssetEditRequests(page);
    const s = await openTemplates(page);
    expect(s.total).toBe(s.items.length); // Baseline fits on one page.
    await selectKind(page, s.filter, kind);
    await assertNames(
      s.rows,
      names(s.items.filter((t) => t.isPallet === (kind === "Pallet"))),
    );
    console.log(await s.main.ariaSnapshot());
    expect(writes).toHaveLength(0);
  });
}

/**
 * Test ID: AT-09
 * Role: Admin
 * Module: Asset Templates
 * Objective: Verify restoring All Types clears the kind filter.
 * Steps: Apply Pallet filtering, then restore All Types.
 * Expected Result: The full template list is restored.
 * Data Safety: Read-only; network writes are blocked.
 * Known Defect: None identified
 */
test("Admin - AT-09 - Restore All Types", async ({ page }) => {
  const writes = await protectAssetEditRequests(page);
  const s = await openTemplates(page);
  expect(s.total).toBe(s.items.length);
  await selectKind(page, s.filter, "Pallet");
  await assertNames(s.rows, names(s.items.filter((t) => t.isPallet)));
  await selectKind(page, s.filter, "All");
  await assertNames(s.rows, names(s.items));
  expect(writes).toHaveLength(0);
});

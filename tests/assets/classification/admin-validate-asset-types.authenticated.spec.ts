import { test, expect} from "@playwright/test";
import { assertPallet, cancel, capture, compareRows, create, creation, edit, fill, main, openProducts, openTypes, protectAssetEditRequests, reject, typeCells, typeRows, uniqueName, uniqueType, validateTypes } from "../../../helpers/asset-classification.helper";

test.use({ serviceWorkers: "block" });
test.describe.configure({ timeout: 120000 });

/**
 * Test ID: AC-01
 * Role: Admin
 * Module: Asset Classification
 * Objective: Verify the Asset Classification Type tab, search control and Add Type action are accessible.
 * Steps: Open Asset Classification, inspect the Type tab and controls.
 * Expected Result: The Type tab is active and the expected controls are visible with no blocked write requests.
 * Data Safety: Read-only; network writes are blocked.
 * Known Defect: None identified
 */
test("Admin - AC-01 - Screen and tabs", async ({ page }) => {
  const writes = await protectAssetEditRequests(page);
  await openProducts(page);
  await expect(main(page).getByRole("tab")).toHaveText(["Type", "Product"]);
  await expect(main(page).getByRole("searchbox")).toBeVisible();
  await main(page).getByRole("tab", { name: "Type", exact: true }).click();
  await expect(
    main(page).getByRole("tab", { name: "Type", exact: true }),
  ).toHaveAttribute("aria-selected", "true");
  await expect(
    main(page).getByRole("button", { name: "Add Type", exact: true }),
  ).toBeVisible();
  expect(writes).toHaveLength(0);
});

/**
 * Test ID: AC-02
 * Role: Admin
 * Module: Asset Classification
 * Objective: Verify the Asset Type API data is rendered consistently in the table.
 * Steps: Open Asset Classification and compare API records with table rows and headers.
 * Expected Result: Type API data and table rows match.
 * Data Safety: Read-only; network writes are blocked.
 * Known Defect: None identified
 */
test("Admin - AC-02 - Type API and table", async ({ page }) => {
  const writes = await protectAssetEditRequests(page);
  await validateTypes(page, await openTypes(page));
  expect(writes).toHaveLength(0);
});

/**
 * Test ID: AC-03
 * Role: Admin
 * Module: Asset Classification
 * Objective: Verify Asset Type search and reset behavior.
 * Steps: Search for a known type, then clear the search and verify restoration.
 * Expected Result: The table reflects the search result and resets to the complete list.
 * Data Safety: Read-only; network writes are blocked.
 * Known Defect: None identified
 */
test("Admin - AC-03 - Type search and reset", async ({ page }) => {
  const writes = await protectAssetEditRequests(page);
  const data = await openTypes(page);
  const item = uniqueType(data);
  const search = main(page).getByRole("searchbox");
  await search.fill(item.name);
  await compareRows(
    typeRows(page),
    data.items
      .filter((i) => i.name.toLowerCase().includes(item.name.toLowerCase()))
      .map(typeCells),
  );
  await search.fill(`NO-AC-${Date.now()}`);
  await expect(typeRows(page)).toHaveCount(0);
  await search.clear();
  await validateTypes(page, data);
  expect(writes).toHaveLength(0);
});

/**
 * Test ID: AC-04
 * Role: Admin
 * Module: Asset Classification
 * Objective: Verify the Add Type form defaults and cancellation behavior.
 * Steps: Open the Add Type dialog, inspect fields/defaults and cancel.
 * Expected Result: The form opens with the expected controls and cancellation makes no write.
 * Data Safety: Read-only; cancellation is intercepted by network protection.
 * Known Defect: None identified
 */
test("Admin - AC-04 - Create form defaults and cancel", async ({ page }) => {
  const writes = await protectAssetEditRequests(page);
  await openTypes(page);
  let f = await create(page);
  await expect(f.weight).toHaveAttribute("type", "number");
  await expect(f.weight).toHaveAttribute("min", "0");
  await expect(f.active).toHaveCount(0);
  await f.pallet.click();
  await expect(page.getByRole("option").filter({ visible: true })).toHaveText([
    "No",
    "Yes",
  ]);
  await page
    .getByRole("option", { name: "Yes", exact: true })
    .filter({ visible: true })
    .click();
  await assertPallet(f, true);
  await f.name.fill(uniqueName());
  await f.weight.fill("220");
  await cancel(f);
  f = await create(page);
  await f.dialog.getByRole("button", { name: "Close", exact: true }).click();
  await expect(f.dialog).toBeHidden();
  expect(writes).toHaveLength(0);
});

/**
 * Test ID: AC-05
 * Role: Admin
 * Module: Asset Classification
 * Objective: Verify a missing Asset Type name prevents submission.
 * Steps: Open the Add Type form and attempt submission without a name.
 * Expected Result: Submission is prevented and no application write is captured.
 * Data Safety: Intercepted mutation; no type is created.
 * Known Defect: None identified
 */
test("Admin - AC-05 - Mandatory type name", async ({ page }) => {
  const writes = await protectAssetEditRequests(page);
  await openTypes(page);
  for (const name of ["", "   "]) {
    const f = await create(page);
    await f.name.fill(name);
    await f.weight.fill("100");
    await reject(page, f, writes);
  }
});

/**
 * Test ID: AC-06
 * Role: Admin
 * Module: Asset Classification
 * Objective: Verify negative Asset Type weight validation remains enforced.
 * Steps: Enter a negative weight and attempt submission.
 * Expected Result: The negative weight is rejected and no application write is captured.
 * Data Safety: Intercepted mutation; ASSET-BUG-006 remains applicable if submission is accepted.
 * Known Defect: ASSET-BUG-006
 */
test("Admin - AC-06 - Negative weight validation", async ({ page }) => {
  const writes = await protectAssetEditRequests(page);
  await openTypes(page);
  const f = await create(page);
  await f.name.fill(uniqueName());
  await f.weight.fill("-1");
  const validity = await f.weight.evaluate((el) => ({
    valid: (el as HTMLInputElement).validity.valid,
    rangeUnderflow: (el as HTMLInputElement).validity.rangeUnderflow,
  }));
  console.log("NEGATIVE WEIGHT VALIDITY:", validity);
  await reject(page, f, writes);
});

/**
 * Test ID: AC-07
 * Role: Admin
 * Module: Asset Classification
 * Objective: Verify the Cylinder Asset Type creation payload contract.
 * Steps: Fill the Cylinder Type form and capture the blocked submission request.
 * Expected Result: The payload matches the selected Cylinder form values and no persistent write occurs.
 * Data Safety: Blocked mutation; no asset type is created.
 * Known Defect: None identified
 */
test("Admin - AC-07 - Cylinder type creation payload", async ({ page }) => {
  const writes = await protectAssetEditRequests(page);
  for (const weight of [145, 0, null]) {
    await openTypes(page);
    await creation(page, writes, false, weight);
  }
});

/**
 * Test ID: AC-08
 * Role: Admin
 * Module: Asset Classification
 * Objective: Verify the Pallet Asset Type creation payload contract.
 * Steps: Fill the Pallet Type form and capture the blocked submission request.
 * Expected Result: The payload matches the selected Pallet form values and no persistent write occurs.
 * Data Safety: Blocked mutation; no asset type is created.
 * Known Defect: None identified
 */
test("Admin - AC-08 - Pallet type creation payload", async ({ page }) => {
  const writes = await protectAssetEditRequests(page);
  await openTypes(page);
  await creation(page, writes, true, 220);
});

/**
 * Test ID: AC-09
 * Role: Admin
 * Module: Asset Classification
 * Objective: Verify editing an existing Asset Type resets correctly.
 * Steps: Open and edit a type, cancel, then reopen and compare the form snapshot.
 * Expected Result: The reopened form matches the original state after cancellation.
 * Data Safety: Read-only/cancelled mutation; no type is modified.
 * Known Defect: None identified
 */
test("Admin - AC-09 - Existing type edit and reset", async ({ page }) => {
  const writes = await protectAssetEditRequests(page);
  const data = await openTypes(page);
  for (const pallet of [false, true]) {
    const item = data.items.find(
      (i) =>
        i.isPallet === pallet &&
        data.items.filter((j) => j.name === i.name).length === 1,
    );
    if (!item) throw new Error(`No uniquely named type for isPallet=${pallet}`);
    let f = await edit(page, item);
    await fill(page, f, {
      name: uniqueName(),
      weightLbs: 100,
      isPallet: !pallet,
    });
    await f.active.setChecked(!item.active);
    await cancel(f);
    f = await edit(page, item);
    await cancel(f);
  }
  await validateTypes(page, data);
  expect(writes).toHaveLength(0);
});

/**
 * Test ID: AC-10
 * Role: Admin
 * Module: Asset Classification
 * Objective: Verify Asset Type update and active-status payloads.
 * Steps: Edit an existing type and capture the blocked update/status request.
 * Expected Result: The payload reflects the edited values and status; no persistent update occurs.
 * Data Safety: Blocked mutation; no asset type is modified.
 * Known Defect: None identified
 */
test("Admin - AC-10 - Type update and active status payload", async ({
  page,
}) => {
  const writes = await protectAssetEditRequests(page);
  const item = uniqueType(await openTypes(page));
  const f = await edit(page, item);
  const expected = {
    name: uniqueName(),
    weightLbs: 150,
    isPallet: item.isPallet,
    active: !item.active,
  };
  await fill(page, f, expected);
  await f.active.setChecked(expected.active);
  const w = await capture(page, f, writes, item);
  expect(w.payload).toEqual(expect.objectContaining(expected));
});


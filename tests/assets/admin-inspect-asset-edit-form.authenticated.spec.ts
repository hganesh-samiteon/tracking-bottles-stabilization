import { test, expect } from "@playwright/test";

import {
  protectAssetListRequests,
  openAssetList,
  applyAssetFilters,
  type Asset,
} from "../../helpers/asset-list-filter.helper";

test.use({
  serviceWorkers: "block",
});

const scenarios = [
  {
    id: "AL-ED-INSPECT-01",
    kind: "Cylinder",
    filter: "Cylinders" as const,
    isPallet: false,
  },
  {
    id: "AL-ED-INSPECT-02",
    kind: "Pallet",
    filter: "Pallets" as const,
    isPallet: true,
  },
];

for (const scenario of scenarios) {
/**
 * Test ID: Each scenario's original ID appears in its generated title and source data
 * Role: Admin
 * Module: Assets
 * Objective: Exercise each generated case using its scenario data while preserving the original ID, role, inputs, and assertions.
 * Steps: Apply each scenario data record's role, identifier, description, and inputs to the shared test flow.
 * Expected Result: Each generated case satisfies the assertions for its declared scenario data; an intercepted request does not imply persistence.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
  test(`Admin - ${scenario.id} - Inspect ${scenario.kind} edit form`, async ({
    page,
  }) => {
    test.setTimeout(90000);

    const blockedWrites = await protectAssetListRequests(page);

    const capturedResponses: {
      endpoint: string;
      status: number;
      body: unknown;
    }[] = [];

    // Capture asset-related GET responses.
    page.on("response", async (response) => {
      const url = new URL(response.url());

      if (
        response.request().method() !== "GET" ||
        url.origin !== "https://bighorn-bottling.vercel.app" ||
        !url.pathname.startsWith("/api/proxy/")
      ) {
        return;
      }

      let body: unknown = null;

      try {
        body = await response.json();
      } catch {
        // Ignore non-JSON responses.
      }

      capturedResponses.push({
        endpoint: url.pathname + url.search,
        status: response.status(),
        body,
      });
    });

    console.log(`\n========== ${scenario.id} ==========`);

    // 1. Navigate to Asset List.
    await openAssetList(page);

    // 2. Filter by Cylinder or Pallet.
    const result = await applyAssetFilters(page, {
      kind: scenario.filter,
    });

    const assets = result.response.data.assets;

    expect(assets.length).toBeGreaterThan(0);

    // Prefer an active record.
    const asset: Asset | undefined =
      assets.find(
        (item) => item.isPallet === scenario.isPallet && item.isActive,
      ) ?? assets.find((item) => item.isPallet === scenario.isPallet);

    expect(asset).toBeDefined();

    if (!asset) {
      throw new Error(`No ${scenario.kind} record available`);
    }

    console.log("\n========== SELECTED ASSET ==========");

    console.log(JSON.stringify(asset, null, 2));

    // 3. Locate the selected Asset List row.
    const table = page.getByRole("main").getByRole("table");

    const row = table.getByRole("row").filter({
      has: page.getByRole("cell", {
        name: asset.serialNumber,
        exact: true,
      }),
    });

    await expect(row).toHaveCount(1);
    await expect(row).toBeVisible();

    const cells = row.getByRole("cell");

    await expect(cells).toHaveCount(10);

    console.log("\n========== SELECTED ROW ==========");

    console.log(await row.ariaSnapshot());

    // 4. Inspect action buttons.
    const actionsCell = cells.nth(9);

    const actionButtons = actionsCell.getByRole("button");

    await expect(actionButtons).toHaveCount(2);

    const actionDetails = await actionButtons.evaluateAll((elements) =>
      elements.map((element, index) => ({
        index,
        text: element.textContent?.trim(),
        title: element.getAttribute("title"),
        ariaLabel: element.getAttribute("aria-label"),
        dataSlot: element.getAttribute("data-slot"),
        html: element.outerHTML,
      })),
    );

    console.log("\n========== ACTION BUTTONS ==========");

    console.log(JSON.stringify(actionDetails, null, 2));

    // 5. Identify Edit by icon/attribute evidence.
    const editActions = actionDetails.filter((action) =>
      /pencil|square-pen|file-pen|edit/i.test(action.html),
    );

    expect(
      editActions.length,
      "Expected exactly one identifiable Edit action",
    ).toBe(1);

    const editIndex = editActions[0].index;

    console.log("Edit action index:", editIndex);

    const responseCountBeforeEdit = capturedResponses.length;

    const editButton = actionButtons.nth(editIndex);

    await expect(editButton).toBeEnabled();

    await editButton.click();

    // 6. Inspect the edit form.
    const dialog = page.getByRole("dialog").filter({ visible: true });

    try {
      await expect(dialog).toHaveCount(1, {
        timeout: 15000,
      });
    } catch (error) {
      console.log("\n========== EDIT SCREEN FALLBACK ==========");

      console.log(await page.locator("body").ariaSnapshot());

      throw error;
    }

    await expect(dialog).toBeVisible();

    // Wait for the existing serial number to load.
    await expect
      .poll(
        () =>
          dialog
            .locator("input")
            .evaluateAll((elements) =>
              elements.map((element) => (element as HTMLInputElement).value),
            ),
        { timeout: 15000 },
      )
      .toContain(asset.serialNumber);

    console.log("\n========== EDIT FORM SNAPSHOT ==========");

    console.log(await dialog.ariaSnapshot());

    const headings = await dialog.getByRole("heading").allTextContents();

    console.log("\n========== FORM HEADINGS ==========");

    console.log(headings);

    // 7. Inspect every input field.
    const inputs = await dialog
      .locator("input, textarea")
      .evaluateAll((elements) =>
        elements.map((element, index) => {
          const field = element as HTMLInputElement | HTMLTextAreaElement;

          const container = field.closest("[data-slot='form-item']");

          return {
            index,
            tag: field.tagName.toLowerCase(),
            type: field.type,
            id: field.id,
            name: field.name,
            placeholder: field.placeholder,
            value: field.value,
            readOnly: field.readOnly,
            disabled: field.disabled,
            required: field.required,
            maxLength: field.maxLength,
            checked:
              field instanceof HTMLInputElement ? field.checked : undefined,
            labels: Array.from(field.labels ?? []).map((label) =>
              label.textContent?.trim(),
            ),
            ariaLabel: field.getAttribute("aria-label"),
            ariaRequired: field.getAttribute("aria-required"),
            surroundingText:
              container?.textContent?.trim() ??
              field.parentElement?.parentElement?.textContent?.trim(),
          };
        }),
      );

    console.log("\n========== FORM INPUTS ==========");

    console.log(JSON.stringify(inputs, null, 2));

    // 8. Inspect dropdowns and selected values.
    const dropdowns = dialog.getByRole("combobox");

    const dropdownDetails = [];

    for (let index = 0; index < (await dropdowns.count()); index++) {
      const dropdown = dropdowns.nth(index);

      const detail = {
        index,
        selectedValue: (await dropdown.innerText()).trim(),
        enabled: await dropdown.isEnabled(),
        ariaLabel: await dropdown.getAttribute("aria-label"),
        html: await dropdown.evaluate((element) => element.outerHTML),
        options: [] as string[],
      };

      if (detail.enabled) {
        await dropdown.click();

        const options = page.getByRole("option").filter({ visible: true });

        try {
          await expect
            .poll(() => options.count(), { timeout: 4000 })
            .toBeGreaterThan(0);

          detail.options = await options.allTextContents();
        } catch {
          console.log(`Dropdown ${index}: accessible options unavailable`);
        }

        await page.keyboard.press("Escape");

        await expect(dialog).toBeVisible();
      }

      dropdownDetails.push(detail);
    }

    console.log("\n========== FORM DROPDOWNS ==========");

    console.log(JSON.stringify(dropdownDetails, null, 2));

    // 9. Inspect checkbox/radio/switch controls.
    const selectionControls = await dialog
      .locator(
        'input[type="checkbox"], ' +
          'input[type="radio"], ' +
          '[role="checkbox"], ' +
          '[role="radio"], ' +
          '[role="switch"]',
      )
      .evaluateAll((elements) =>
        elements.map((element, index) => ({
          index,
          text: element.textContent?.trim(),
          role: element.getAttribute("role"),
          ariaChecked: element.getAttribute("aria-checked"),
          html: element.outerHTML,
        })),
      );

    console.log("\n========== SELECTION CONTROLS ==========");

    console.log(JSON.stringify(selectionControls, null, 2));

    // 10. Inspect form buttons.
    const formButtons = [];

    for (const button of await dialog.getByRole("button").all()) {
      formButtons.push({
        text: (await button.innerText()).trim(),
        ariaLabel: await button.getAttribute("aria-label"),
        title: await button.getAttribute("title"),
        enabled: await button.isEnabled(),
        type: await button.getAttribute("type"),
      });
    }

    console.log("\n========== FORM BUTTONS ==========");

    console.table(formButtons);

    // 11. Inspect API responses triggered by Edit.
    const editResponses = capturedResponses.slice(responseCountBeforeEdit);

    console.log("\n========== EDIT API ENDPOINTS ==========");

    console.table(
      editResponses.map((response) => ({
        endpoint: response.endpoint,
        status: response.status,
      })),
    );

    const assetDetailResponses = editResponses.filter((response) =>
      /\/api\/proxy\/assets\/\d+(?:[/?]|$)/.test(response.endpoint),
    );

    console.log("\n========== ASSET DETAIL API RESPONSE ==========");

    console.log(JSON.stringify(assetDetailResponses, null, 2));

    // 12. Save evidence.
    await page.screenshot({
      path: test
        .info()
        .outputPath(`${scenario.kind.toLowerCase()}-edit-form.png`),
      fullPage: true,
    });

    await test.info().attach(`${scenario.kind}-edit-inventory`, {
      body: JSON.stringify(
        {
          asset,
          actionDetails,
          editIndex,
          headings,
          inputs,
          dropdownDetails,
          selectionControls,
          formButtons,
          assetDetailResponses,
          blockedWrites,
        },
        null,
        2,
      ),
      contentType: "application/json",
    });

    // 13. Cancel without changing data.
    const cancelButton = dialog.getByRole("button", {
      name: "Cancel",
      exact: true,
    });

    await expect(cancelButton).toBeVisible();

    await cancelButton.click();

    await expect(dialog).toHaveCount(0);

    await expect(row).toBeVisible();

    // 14. Verify no write requests occurred.
    expect(blockedWrites).toHaveLength(0);

    console.log("\n========== INSPECTION SUMMARY ==========");

    console.table([
      {
        kind: scenario.kind,
        assetId: asset.id,
        inputFields: inputs.length,
        dropdowns: dropdownDetails.length,
        selectionControls: selectionControls.length,
        editApiResponses: editResponses.length,
        blockedWrites: blockedWrites.length,
      },
    ]);

    console.log(`${scenario.kind} edit inspection: COMPLETED`);
  });
}

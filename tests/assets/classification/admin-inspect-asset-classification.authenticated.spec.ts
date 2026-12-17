import { test, expect, type Page, type Response } from "@playwright/test";

import { openAssetList } from "../../../helpers/asset-list-filter.helper";

import { protectAssetEditRequests } from "../../../helpers/asset-edit.helper";

test.use({
  serviceWorkers: "block",
});

async function inspectScreen(page: Page, label: string) {
  const main = page.getByRole("main");

  console.log(`\n========== ${label} ==========`);

  console.log("URL:", page.url());

  console.log(await main.ariaSnapshot());

  const tables = await main.getByRole("table").evaluateAll((elements) =>
    elements.map((table, index) => ({
      index,

      headers: Array.from(table.querySelectorAll("th")).map((header) =>
        header.textContent?.trim(),
      ),

      rowCount: table.querySelectorAll("tbody tr").length,

      rows: Array.from(table.querySelectorAll("tbody tr"))
        .slice(0, 20)
        .map((row) =>
          Array.from(row.querySelectorAll("td")).map((cell) =>
            cell.textContent?.trim(),
          ),
        ),
    })),
  );

  console.log("\n========== TABLE DATA ==========");

  console.log(JSON.stringify(tables, null, 2));

  const controls = await main
    .locator("button, input, select, textarea, [role='tab'], [role='combobox']")
    .filter({ visible: true })
    .evaluateAll((elements) =>
      elements.map((element, index) => ({
        index,
        tag: element.tagName.toLowerCase(),
        text: element.textContent?.trim(),
        role: element.getAttribute("role"),
        type: element.getAttribute("type"),
        title: element.getAttribute("title"),
        placeholder: element.getAttribute("placeholder"),
        ariaLabel: element.getAttribute("aria-label"),
        disabled:
          element.hasAttribute("disabled") ||
          element.getAttribute("aria-disabled") === "true",
        icons: Array.from(element.querySelectorAll("svg")).map((svg) =>
          svg.getAttribute("class"),
        ),
      })),
    );

  console.log("\n========== SCREEN CONTROLS ==========");

  console.log(JSON.stringify(controls, null, 2));
}

async function inspectDialog(page: Page, label: string) {
  const dialog = page.getByRole("dialog").filter({ visible: true });

  await expect(dialog).toHaveCount(1);

  console.log(`\n========== ${label} ==========`);

  console.log(await dialog.ariaSnapshot());

  const fields = await dialog
    .locator(
      "input, textarea, select, [role='combobox'], [role='checkbox'], [role='radio']",
    )
    .filter({ visible: true })
    .evaluateAll((elements) =>
      elements.map((element, index) => ({
        index,
        tag: element.tagName.toLowerCase(),
        id: element.id,
        type: element.getAttribute("type"),
        placeholder: element.getAttribute("placeholder"),
        name: element.getAttribute("name"),
        role: element.getAttribute("role"),
        required: element.hasAttribute("required"),
        maxLength: element.getAttribute("maxlength"),
        min: element.getAttribute("min"),
        max: element.getAttribute("max"),
        step: element.getAttribute("step"),
        checked:
          element instanceof HTMLInputElement
            ? element.checked
            : element.getAttribute("aria-checked"),
        value:
          element instanceof HTMLInputElement ||
          element instanceof HTMLTextAreaElement
            ? element.value
            : element.textContent?.trim(),
        html: element.outerHTML.slice(0, 1800),
      })),
    );

  console.log("\n========== FORM FIELDS ==========");

  console.log(JSON.stringify(fields, null, 2));

  // Inspect dropdown options without saving.
  const dropdowns = dialog.getByRole("combobox");

  for (let index = 0; index < (await dropdowns.count()); index++) {
    const dropdown = dropdowns.nth(index);

    if (!(await dropdown.isVisible()) || !(await dropdown.isEnabled())) {
      continue;
    }

    await dropdown.click();

    const options = await page
      .getByRole("option")
      .filter({ visible: true })
      .allTextContents();

    console.log({
      dropdownIndex: index,
      options,
    });

    await page.keyboard.press("Escape");

    if (!(await dialog.isVisible())) {
      throw new Error("Dialog unexpectedly closed while inspecting dropdown");
    }
  }

  // Inspect alternate radio-button form states.
  const palletRadio = dialog.getByRole("radio", {
    name: "Pallet",
    exact: true,
  });

  if ((await palletRadio.count()) === 1 && (await palletRadio.isEnabled())) {
    await palletRadio.click();

    console.log("\n========== PALLET FORM STATE ==========");

    console.log(await dialog.ariaSnapshot());

    const cylinderRadio = dialog.getByRole("radio", {
      name: "Cylinder",
      exact: true,
    });

    if (
      (await cylinderRadio.count()) === 1 &&
      (await cylinderRadio.isEnabled())
    ) {
      await cylinderRadio.click();

      console.log("\n========== CYLINDER FORM STATE ==========");

      console.log(await dialog.ariaSnapshot());
    }
  }

  await dialog.screenshot({
    path: test
      .info()
      .outputPath(`${label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.png`),
  });

  const cancelButton = dialog.getByRole("button", {
    name: "Cancel",
    exact: true,
  });

  const closeButton = dialog.getByRole("button", {
    name: "Close",
    exact: true,
  });

  if ((await cancelButton.count()) === 1) {
    await cancelButton.click();
  } else if ((await closeButton.count()) === 1) {
    await closeButton.click();
  } else {
    await page.keyboard.press("Escape");
  }

  await expect(dialog).toBeHidden();
}

async function inspectActions(page: Page, label: string) {
  const main = page.getByRole("main");

  const createButtons = main
    .getByRole("button", {
      name: /^(Add|Create|New)\s+.+$/i,
    })
    .filter({ visible: true });

  const createNames = await createButtons.allTextContents();

  console.log("\n========== CREATE ACTIONS ==========");

  console.log(createNames);

  for (const rawName of createNames) {
    const name = rawName.trim();

    const button = main.getByRole("button", {
      name,
      exact: true,
    });

    if ((await button.count()) !== 1 || !(await button.isEnabled())) {
      continue;
    }

    await button.click();

    await inspectDialog(page, `${label} - ${name}`);
  }

  const tables = main.getByRole("table");

  for (let index = 0; index < (await tables.count()); index++) {
    const rows = tables.nth(index).locator("tbody tr");

    if ((await rows.count()) === 0) {
      continue;
    }

    const row = rows.first();

    console.log("\n========== FIRST RECORD ==========");

    console.log(await row.ariaSnapshot());

    const actions = await row.getByRole("button").evaluateAll((elements) =>
      elements.map((element) => ({
        text: element.textContent?.trim(),
        title: element.getAttribute("title"),
        ariaLabel: element.getAttribute("aria-label"),
        icons: Array.from(element.querySelectorAll("svg")).map((svg) =>
          svg.getAttribute("class"),
        ),
      })),
    );

    console.log("\n========== ROW ACTIONS ==========");

    console.log(JSON.stringify(actions, null, 2));

    const editButton = row
      .locator(
        "button:has(svg.lucide-pencil), " +
          "button:has(svg.lucide-pencil-line), " +
          "button:has(svg.lucide-square-pen)",
      )
      .filter({ visible: true });

    if ((await editButton.count()) === 1) {
      await editButton.click();

      await inspectDialog(page, `${label} - EDIT TABLE ${index + 1}`);
    }
  }
}

/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Admin
 * Module: Asset Classification
 * Objective: Verify Inspect Asset Classification management using the explicit actions and assertions in this test.
 * Steps: Follow the Inspect Asset Classification management flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The read-only observations and explicit readiness/data-safety assertions in this scenario are recorded; inspection alone is not full functional verification.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - Inspect Asset Classification management", async ({ page }) => {
  test.setTimeout(120000);

  const writes = await protectAssetEditRequests(page);

  const responses: unknown[] = [];
  const pending: Promise<void>[] = [];

  const onResponse = (response: Response) => {
    const url = new URL(response.url());

    if (
      url.origin !== new URL(page.url()).origin ||
      !url.pathname.startsWith("/api/proxy/")
    ) {
      return;
    }

    const task = (async () => {
      let body: unknown;

      try {
        body = await response.json();
      } catch {
        body = "Non-JSON response";
      }

      responses.push({
        method: response.request().method(),
        endpoint: url.pathname + url.search,
        status: response.status(),
        body,
      });
    })();

    void task.catch(() => {});

    pending.push(task);
  };

  await openAssetList(page);

  page.on("response", onResponse);

  try {
    const navigation = page.getByRole("navigation").getByRole("button", {
      name: "Asset Classification",
      exact: true,
    });

    await expect(navigation).toBeVisible();

    await navigation.click();

    await expect(
      page.getByRole("heading", {
        name: "Asset Classification",
        exact: true,
      }),
    ).toBeVisible({
      timeout: 15000,
    });

    const main = page.getByRole("main");

    await expect(main).toBeVisible();

    await expect(main.getByText(/^Loading/i)).toHaveCount(0, {
      timeout: 15000,
    });

    await inspectScreen(page, "ASSET CLASSIFICATION INITIAL SCREEN");

    const tabs = main.getByRole("tab").filter({ visible: true });

    const tabNames = await tabs.allTextContents();

    console.log("\n========== DISCOVERED TABS ==========");

    console.log(tabNames);

    if (tabNames.length > 0) {
      for (const rawName of tabNames) {
        const name = rawName.trim();

        const tab = main.getByRole("tab", {
          name,
          exact: true,
        });

        await expect(tab).toBeVisible();

        await tab.click();

        await expect(tab).toHaveAttribute("aria-selected", "true");

        await expect(main.getByText(/^Loading/i)).toHaveCount(0, {
          timeout: 15000,
        });

        await inspectScreen(page, name.toUpperCase());

        await inspectActions(page, name);
      }
    } else {
      console.log("No separate classification tabs found.");

      await inspectActions(page, "Asset Classification");
    }

    await page.screenshot({
      path: test.info().outputPath("asset-classification-screen.png"),
      fullPage: true,
    });
  } finally {
    page.off("response", onResponse);

    await Promise.allSettled(pending);

    console.log("\n========== CAPTURED API RESPONSES ==========");

    console.log(JSON.stringify(responses, null, 2));

    console.log("\n========== BLOCKED WRITES ==========");

    console.log(JSON.stringify(writes, null, 2));

    await test.info().attach("asset-classification-inspection", {
      body: JSON.stringify({ responses, writes }, null, 2),
      contentType: "application/json",
    });
  }

  expect(writes).toHaveLength(0);

  console.log("\n========== CLASSIFICATION INSPECTION COMPLETE ==========");
});

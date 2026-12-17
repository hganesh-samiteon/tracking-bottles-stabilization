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

      headers: Array.from(table.querySelectorAll("th")).map((element) =>
        element.textContent?.trim(),
      ),

      rowCount: table.querySelectorAll("tbody tr").length,

      rows: Array.from(table.querySelectorAll("tbody tr"))
        .slice(0, 10)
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
    .locator("input, textarea, select, [role='combobox']")
    .filter({ visible: true })
    .evaluateAll((elements) =>
      elements.map((element, index) => ({
        index,
        tag: element.tagName.toLowerCase(),
        type: element.getAttribute("type"),
        placeholder: element.getAttribute("placeholder"),
        name: element.getAttribute("name"),
        required: element.hasAttribute("required"),
        maxLength: element.getAttribute("maxlength"),
        min: element.getAttribute("min"),
        max: element.getAttribute("max"),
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

  await dialog.screenshot({
    path: test
      .info()
      .outputPath(`${label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.png`),
  });

  const cancelButton = dialog.getByRole("button", {
    name: "Cancel",
    exact: true,
  });

  if ((await cancelButton.count()) === 1) {
    await cancelButton.click();
  } else {
    await page.keyboard.press("Escape");
  }

  await expect(dialog).toBeHidden();
}

async function inspectActions(page: Page, label: string) {
  const main = page.getByRole("main");

  const createButton = main
    .getByRole("button", {
      name: /^(Add|Create|New)\s+(Manufacturer|Capacity|Valve)(\s+Size)?$/i,
    })
    .filter({ visible: true });

  const createCount = await createButton.count();

  console.log("Visible create buttons:", createCount);

  if (createCount === 1) {
    await expect(createButton).toBeEnabled();

    await createButton.click();

    await inspectDialog(page, `${label} - CREATE FORM`);
  } else {
    console.log("Create button not uniquely identified.");
  }

  const rows = main.getByRole("table").locator("tbody tr");

  if ((await rows.count()) === 0) {
    console.log("No existing rows available.");
    return;
  }

  const firstRow = rows.first();

  console.log("\n========== FIRST RECORD ==========");

  console.log(await firstRow.ariaSnapshot());

  const editButton = firstRow
    .locator(
      "button:has(svg.lucide-pencil), " +
        "button:has(svg.lucide-pencil-line), " +
        "button:has(svg.lucide-square-pen)",
    )
    .filter({ visible: true });

  if ((await editButton.count()) === 1) {
    await editButton.click();

    await inspectDialog(page, `${label} - EDIT FORM`);
  } else {
    console.log("Edit button not uniquely identified.");
  }
}

/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Admin
 * Module: Asset Specifications
 * Objective: Verify Inspect Asset Specifications management using the explicit actions and assertions in this test.
 * Steps: Follow the Inspect Asset Specifications management flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The read-only observations and explicit readiness/data-safety assertions in this scenario are recorded; inspection alone is not full functional verification.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - Inspect Asset Specifications management", async ({ page }) => {
  test.setTimeout(120000);

  const writes = await protectAssetEditRequests(page);

  const responses: unknown[] = [];

  const pending: Promise<void>[] = [];

  const relevantEndpoints = [
    "/api/proxy/manufacturers",
    "/api/proxy/capacities",
    "/api/proxy/valves",
    "/api/proxy/asset-types",
  ];

  const onResponse = (response: Response) => {
    const url = new URL(response.url());

    if (!relevantEndpoints.includes(url.pathname)) {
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

  // Start listening before navigation so that
  // authenticated lookup responses are captured.
  page.on("response", onResponse);

  try {
    await openAssetList(page);

    const navigation = page.getByRole("navigation").getByRole("button", {
      name: "Asset Specifications",
      exact: true,
    });

    await expect(navigation).toBeVisible();

    await navigation.click();

    await expect(
      page.getByRole("heading", {
        name: "Asset Specifications",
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

    await inspectScreen(page, "ASSET SPECIFICATIONS INITIAL SCREEN");

    // Discover actual tabs or category controls.
    const sections = [
      {
        label: "Manufacturers",
        pattern: /^Manufacturers?$/i,
      },
      {
        label: "Capacities",
        pattern: /^(Capacities|Capacity)$/i,
      },
      {
        label: "Valves",
        pattern: /^(Valves?|Valve Sizes?)$/i,
      },
    ];

    let discoveredSections = 0;

    for (const section of sections) {
      const control = main
        .getByRole("tab", {
          name: section.pattern,
        })
        .or(
          main.getByRole("button", {
            name: section.pattern,
          }),
        )
        .filter({ visible: true });

      const count = await control.count();

      if (count !== 1) {
        console.log(`${section.label}: unique section control not found`);

        continue;
      }

      discoveredSections++;

      await control.click();

      await expect(main.getByText(/^Loading/i)).toHaveCount(0, {
        timeout: 15000,
      });

      await inspectScreen(page, section.label.toUpperCase());

      await inspectActions(page, section.label);
    }

    if (discoveredSections === 0) {
      console.log("No separate section controls detected.");

      await inspectActions(page, "Asset Specifications");
    }

    await page.screenshot({
      path: test.info().outputPath("asset-specifications-screen.png"),
      fullPage: true,
    });
  } finally {
    page.off("response", onResponse);

    await Promise.allSettled(pending);

    console.log("\n========== CAPTURED API RESPONSES ==========");

    console.log(JSON.stringify(responses, null, 2));

    console.log("\n========== BLOCKED WRITES ==========");

    console.log(JSON.stringify(writes, null, 2));

    await test.info().attach("asset-specifications-inspection", {
      body: JSON.stringify(
        {
          responses,
          writes,
        },
        null,
        2,
      ),
      contentType: "application/json",
    });
  }

  expect(writes).toHaveLength(0);

  console.log("\n========== SPECIFICATIONS INSPECTION COMPLETE ==========");
});

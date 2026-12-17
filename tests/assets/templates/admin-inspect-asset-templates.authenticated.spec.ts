import { test, expect, type Page, type Response } from "@playwright/test";

import { openAssetList } from "../../../helpers/asset-list-filter.helper";

import { protectAssetEditRequests } from "../../../helpers/asset-edit.helper";

test.use({
  serviceWorkers: "block",
});

async function inspectControls(page: Page) {
  return page
    .locator("button, input, select, textarea, a, [role='combobox']")
    .filter({ visible: true })
    .evaluateAll((elements) =>
      elements.map((element, index) => ({
        index,
        tag: element.tagName.toLowerCase(),
        text: element.textContent?.trim(),
        type: element.getAttribute("type"),
        placeholder: element.getAttribute("placeholder"),
        title: element.getAttribute("title"),
        ariaLabel: element.getAttribute("aria-label"),
        disabled:
          element.hasAttribute("disabled") ||
          element.getAttribute("aria-disabled") === "true",
        role: element.getAttribute("role"),
        html: element.outerHTML.slice(0, 2500),
      })),
    );
}

/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Admin
 * Module: Asset Templates
 * Objective: Verify Inspect Asset Templates management using the explicit actions and assertions in this test.
 * Steps: Follow the Inspect Asset Templates management flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The read-only observations and explicit readiness/data-safety assertions in this scenario are recorded; inspection alone is not full functional verification.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - Inspect Asset Templates management", async ({ page }) => {
  test.setTimeout(120000);

  const writes = await protectAssetEditRequests(page);

  const apiResponses: unknown[] = [];
  const pendingResponses: Promise<void>[] = [];

  // Capture relevant API responses.
  const onResponse = (response: Response) => {
    const url = new URL(response.url());

    if (!url.pathname.startsWith("/api/")) {
      return;
    }

    const task = (async () => {
      let body: unknown = null;

      try {
        body = await response.json();
      } catch {
        body = "Non-JSON response";
      }

      apiResponses.push({
        method: response.request().method(),
        endpoint: url.pathname + url.search,
        status: response.status(),
        body,
      });
    })();

    void task.catch(() => {});

    pendingResponses.push(task);
  };

  // 1. Open Assets module.
  await openAssetList(page);

  page.on("response", onResponse);

  try {
    console.log("\n========== ASSETS NAVIGATION ==========");

    console.log(await page.locator("body").ariaSnapshot());

    const navigation = await page
      .locator("button, a")
      .filter({ visible: true })
      .evaluateAll((elements) =>
        elements.map((element, index) => ({
          index,
          text: element.textContent?.trim(),
          title: element.getAttribute("title"),
          ariaLabel: element.getAttribute("aria-label"),
          href: element.getAttribute("href"),
        })),
      );

    console.log("\n========== AVAILABLE NAVIGATION ==========");

    console.log(JSON.stringify(navigation, null, 2));

    // 2. Locate Asset Templates navigation.
    const templateNavigation = page
      .getByText(/^(Asset Templates|Templates|Asset Batch Templates)$/i)
      .filter({ visible: true });

    const navigationCount = await templateNavigation.count();

    console.log({
      templateNavigationCount: navigationCount,
    });

    if (navigationCount !== 1) {
      console.log(
        "\nAsset Templates navigation could not be uniquely identified.",
      );

      console.log(await page.locator("body").ariaSnapshot());

      throw new Error("Inspect available navigation before proceeding.");
    }

    await templateNavigation.click();

    // 3. Wait for a template screen indicator.
    await expect
      .poll(async () => await page.getByRole("main").innerText(), {
        timeout: 15000,
      })
      .toMatch(/template/i);

    // Allow relevant template loading indicators to disappear.
    const loading = page.getByText(/^Loading.*templates/i);

    await expect(loading).toHaveCount(0, {
      timeout: 15000,
    });

    console.log("\n========== TEMPLATE SCREEN ==========");

    console.log("Current URL:", page.url());

    console.log(await page.locator("body").ariaSnapshot());

    // 4. Inspect visible tables.
    const tables = await page.getByRole("table").evaluateAll((elements) =>
      elements.map((table, index) => ({
        index,
        headers: Array.from(table.querySelectorAll("th")).map((header) =>
          header.textContent?.trim(),
        ),
        rowCount: table.querySelectorAll("tbody tr").length,
        sampleRows: Array.from(table.querySelectorAll("tbody tr"))
          .slice(0, 5)
          .map((row) =>
            Array.from(row.querySelectorAll("td")).map((cell) =>
              cell.textContent?.trim(),
            ),
          ),
      })),
    );

    console.log("\n========== TEMPLATE TABLE STRUCTURE ==========");

    console.log(JSON.stringify(tables, null, 2));

    // 5. Inspect search, filters and action buttons.
    console.log("\n========== TEMPLATE SCREEN CONTROLS ==========");

    console.log(JSON.stringify(await inspectControls(page), null, 2));

    await page.screenshot({
      path: test.info().outputPath("asset-templates-screen.png"),
      fullPage: true,
    });

    // 6. Inspect create template form.
    const createButton = page
      .getByRole("button", {
        name: /^(Add|Create|New)( Asset)? Template$/i,
      })
      .filter({ visible: true });

    if ((await createButton.count()) === 1) {
      await expect(createButton).toBeEnabled();

      await createButton.click();

      const dialog = page.getByRole("dialog").filter({ visible: true });

      await expect(dialog).toHaveCount(1);

      console.log("\n========== CREATE TEMPLATE FORM ==========");

      console.log(await dialog.ariaSnapshot());

      console.log("\n========== CREATE TEMPLATE HTML ==========");

      console.log(await dialog.evaluate((element) => element.outerHTML));

      await dialog.screenshot({
        path: test.info().outputPath("create-asset-template.png"),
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
    } else {
      console.log("Unique create template button not identified.");
    }

    // 7. Inspect existing template row actions.
    const rows = page.getByRole("table").locator("tbody tr");

    if ((await rows.count()) > 0) {
      const firstRow = rows.first();

      console.log("\n========== FIRST TEMPLATE ROW ==========");

      console.log(await firstRow.ariaSnapshot());

      const rowActions = await firstRow
        .locator("button")
        .evaluateAll((elements) =>
          elements.map((element, index) => ({
            index,
            text: element.textContent?.trim(),
            title: element.getAttribute("title"),
            ariaLabel: element.getAttribute("aria-label"),
            html: element.outerHTML,
          })),
        );

      console.log("\n========== TEMPLATE ROW ACTIONS ==========");

      console.log(JSON.stringify(rowActions, null, 2));

      // Inspect edit form only if pencil action exists.
      const editButton = firstRow.locator("button:has(svg.lucide-pencil)");

      if ((await editButton.count()) === 1) {
        await editButton.click();

        const dialog = page.getByRole("dialog").filter({ visible: true });

        await expect(dialog).toHaveCount(1);

        console.log("\n========== EDIT TEMPLATE FORM ==========");

        console.log(await dialog.ariaSnapshot());

        console.log("\n========== EDIT TEMPLATE HTML ==========");

        console.log(await dialog.evaluate((element) => element.outerHTML));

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
    }
  } finally {
    page.off("response", onResponse);

    await Promise.allSettled(pendingResponses);

    console.log("\n========== CAPTURED API RESPONSES ==========");

    console.log(JSON.stringify(apiResponses, null, 2));

    console.log("\n========== BLOCKED WRITES ==========");

    console.log(JSON.stringify(writes, null, 2));

    await test.info().attach("asset-template-inspection", {
      body: JSON.stringify({ apiResponses, writes }, null, 2),
      contentType: "application/json",
    });
  }

  expect(writes).toHaveLength(0);

  console.log("\n========== TEMPLATE INSPECTION COMPLETE ==========");
});

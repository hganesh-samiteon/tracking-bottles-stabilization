import { test, expect } from "@playwright/test";

import {
  openAssetList,
  applyAssetFilters,
  protectAssetListRequests,
} from "../../helpers/asset-list-filter.helper";

test.use({
  serviceWorkers: "block",
});

/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Admin
 * Module: Assets
 * Objective: Verify Inspect Cylinder and Pallet barcode functionality using the explicit actions and assertions in this test.
 * Steps: Follow the Inspect Cylinder and Pallet barcode functionality flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The read-only observations and explicit readiness/data-safety assertions in this scenario are recorded; inspection alone is not full functional verification.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - Inspect Cylinder and Pallet barcode functionality", async ({
  page,
}) => {
  test.setTimeout(90000);

  const blockedWrites = await protectAssetListRequests(page);

  for (const kind of ["Cylinders", "Pallets"] as const) {
    console.log(`\n========== ${kind.toUpperCase()} ==========`);

    // 1. Navigate to Asset List.
    await openAssetList(page);

    const result = await applyAssetFilters(page, {
      kind,
    });

    // 2. Select an existing asset.
    const asset = result.response.data.assets.find(
      (item) => item.isPallet === (kind === "Pallets") && Boolean(item.barcode),
    );

    if (!asset) {
      throw new Error(`No suitable ${kind} asset found`);
    }

    console.log("\n========== SELECTED ASSET ==========");

    console.log(JSON.stringify(asset, null, 2));

    // 3. Locate the asset row.
    const row = page
      .getByRole("main")
      .getByRole("table")
      .getByRole("row")
      .filter({
        has: page.getByRole("cell", {
          name: asset.serialNumber,
          exact: true,
        }),
      });

    await expect(row).toHaveCount(1);

    await expect(row).toBeVisible();

    const barcodeButton = row.locator("button:has(svg.lucide-barcode)");

    await expect(barcodeButton).toHaveCount(1);

    await expect(barcodeButton).toBeEnabled();

    console.log("\n========== BARCODE ACTION ==========");

    console.log(await barcodeButton.evaluate((element) => element.outerHTML));

    // 4. Capture network activity triggered by Barcode.
    const requests: {
      method: string;
      endpoint: string;
      resourceType: string;
    }[] = [];

    const onRequest = (request: import("@playwright/test").Request) => {
      const url = new URL(request.url());

      if (url.pathname.startsWith("/api/")) {
        requests.push({
          method: request.method(),
          endpoint: url.pathname + url.search,
          resourceType: request.resourceType(),
        });
      }
    };

    page.on("request", onRequest);

    try {
      await barcodeButton.click();

      const dialog = page.getByRole("dialog").filter({ visible: true });

      try {
        await expect(dialog).toHaveCount(1, {
          timeout: 10000,
        });
      } catch (error) {
        console.log("\n========== BARCODE SCREEN FALLBACK ==========");

        console.log("Current URL:", page.url());

        console.log(await page.locator("body").ariaSnapshot());

        throw error;
      }

      await expect(dialog).toBeVisible();

      // 5. Inspect the dialog.
      console.log("\n========== BARCODE DIALOG ==========");

      console.log(await dialog.ariaSnapshot());

      console.log("\n========== DIALOG TEXT ==========");

      console.log(await dialog.innerText());

      console.log("\n========== DIALOG HTML ==========");

      console.log(await dialog.evaluate((element) => element.outerHTML));

      // 6. Inspect barcode rendering elements.
      const visualElements = await dialog
        .locator("svg, canvas, img")
        .evaluateAll((elements) =>
          elements.map((element, index) => ({
            index,
            tag: element.tagName.toLowerCase(),
            id: element.getAttribute("id"),
            class: element.getAttribute("class"),
            width: element.getAttribute("width"),
            height: element.getAttribute("height"),
            alt: element.getAttribute("alt"),
            ariaLabel: element.getAttribute("aria-label"),
            src: element.getAttribute("src")?.slice(0, 300),
            renderedWidth: element.getBoundingClientRect().width,
            renderedHeight: element.getBoundingClientRect().height,
            html: element.outerHTML.slice(0, 3000),
          })),
        );

      console.log("\n========== BARCODE VISUAL ELEMENTS ==========");

      console.log(JSON.stringify(visualElements, null, 2));

      // 7. Inspect available actions.
      const buttons = await dialog.getByRole("button").evaluateAll((elements) =>
        elements.map((element, index) => ({
          index,
          text: element.textContent?.trim(),
          title: element.getAttribute("title"),
          ariaLabel: element.getAttribute("aria-label"),
          html: element.outerHTML,
        })),
      );

      console.log("\n========== BARCODE DIALOG BUTTONS ==========");

      console.log(JSON.stringify(buttons, null, 2));

      const links = await dialog.locator("a").evaluateAll((elements) =>
        elements.map((element) => ({
          text: element.textContent?.trim(),
          href: element.getAttribute("href")?.slice(0, 300),
          download: element.getAttribute("download"),
        })),
      );

      console.log("\n========== BARCODE DOWNLOAD LINKS ==========");

      console.log(JSON.stringify(links, null, 2));

      console.log("\n========== BARCODE API REQUESTS ==========");

      console.table(requests);

      // 8. Capture evidence.
      await dialog.screenshot({
        path: test.info().outputPath(`${kind.toLowerCase()}-barcode.png`),
      });

      await test.info().attach(`${kind.toLowerCase()}-barcode-inspection`, {
        body: JSON.stringify(
          {
            asset,
            visualElements,
            buttons,
            links,
            requests,
          },
          null,
          2,
        ),
        contentType: "application/json",
      });

      // 9. Close without invoking print or download.
      const closeButton = dialog.getByRole("button", {
        name: /^(close|cancel)$/i,
      });

      if ((await closeButton.count()) === 1) {
        await closeButton.click();
      } else {
        await page.keyboard.press("Escape");
      }

      await expect(dialog).toHaveCount(0);

      await expect(row).toBeVisible();

      expect(blockedWrites).toHaveLength(0);

      console.log(`\n${kind} barcode inspection: PASSED`);
    } finally {
      page.off("request", onRequest);
    }
  }

  console.log("\n========== INSPECTION COMPLETE ==========");

  console.log("Blocked writes:", blockedWrites);
});

import { test, expect } from "@playwright/test";
import { protectAssetEditRequests } from "../../helpers/asset-edit.helper";

test.use({ serviceWorkers: "block" });

test("Admin - Inspect Dashboard", async ({ page }) => {
  const blocked = await protectAssetEditRequests(page);

  try {
    const pending = page.waitForResponse(
      (r) =>
        new URL(r.url()).pathname === "/api/proxy/reports/dashboard/summary" &&
        r.request().method() === "GET" &&
        r.status() === 200,
      { timeout: 30000 },
    );

    await page.goto("/dashboard");

    const response = await pending;

    console.log("DASHBOARD API:", response.url());
    console.log(JSON.stringify(await response.json(), null, 2));

    const main = page.getByRole("main");

    await expect(main).toBeVisible();

    await page.waitForTimeout(1500);

    console.log("DASHBOARD SCREEN:", await page.locator("body").ariaSnapshot());

    console.log(
      "DASHBOARD CONTROLS:",
      JSON.stringify(
        await main
          .locator("button, select, [role='combobox']")
          .evaluateAll((elements) =>
            elements.map((el) => ({
              text: el.textContent?.trim(),
              role: el.getAttribute("role"),
              ariaLabel: el.getAttribute("aria-label"),
              title: el.getAttribute("title"),
              disabled: el.hasAttribute("disabled"),
            })),
          ),
        null,
        2,
      ),
    );
  } finally {
    console.log("BLOCKED WRITES:", blocked);
  }
});

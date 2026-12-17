import { test, expect} from "@playwright/test";
import { rates, rateRow, existing, schedule, cancel, reject, submit } from "../../helpers/rental-rates.helper";
import { protectAssetEditRequests } from "../../helpers/asset-edit.helper";

test.use({ serviceWorkers: "block" });
test.describe.configure({ timeout: 90000 });

/**
 * Test ID: RR-06
 * Role: Admin
 * Module: Rental Rates
 * Objective: Verify RR-06 - Schedule form defaults and constraints using the explicit actions and assertions in this test.
 * Steps: Follow the RR-06 - Schedule form defaults and constraints flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - RR-06 - Schedule form defaults and constraints", async ({
  page,
}) => {
  const w = await protectAssetEditRequests(page);
  const { data } = await rates(page);
  const f = await schedule(page, existing(data));
  await expect(f.rate).toHaveAttribute("type", "number");
  await expect(f.rate).toHaveAttribute("min", "0.01");
  await expect(f.rate).toHaveAttribute("step", "0.01");
  await expect(f.dialog).toContainText(
    "Scheduling a rate closes any currently open rate",
  );
  await cancel(f);
  expect(w).toHaveLength(0);
});

/**
 * Test ID: RR-07
 * Role: Admin
 * Module: Rental Rates
 * Objective: Verify RR-07 - Mandatory rate using the explicit actions and assertions in this test.
 * Steps: Follow the RR-07 - Mandatory rate flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - RR-07 - Mandatory rate", async ({ page }) => {
  const w = await protectAssetEditRequests(page);
  const { data } = await rates(page);
  await reject(page, await schedule(page, existing(data)), w);
});

/**
 * Test ID: RR-08
 * Role: Admin
 * Module: Rental Rates
 * Objective: Verify RR-08 - Negative and zero rates rejected using the explicit actions and assertions in this test.
 * Steps: Follow the RR-08 - Negative and zero rates rejected flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The stated validation, access, or boundary behavior matches the assertions; write-sensitive requests remain protected.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - RR-08 - Negative and zero rates rejected", async ({ page }) => {
  const w = await protectAssetEditRequests(page);
  const { data } = await rates(page);
  for (const value of ["-1", "0"]) {
    const f = await schedule(page, existing(data));
    await f.rate.fill(value);
    console.log(
      "RATE VALIDITY:",
      await f.rate.evaluate(
        (e) => (e as HTMLInputElement).validity.rangeUnderflow,
      ),
    );
    await reject(page, f, w);
  }
});

/**
 * Test ID: RR-09
 * Role: Admin
 * Module: Rental Rates
 * Objective: Verify RR-09 - Minimum and decimal scheduling payloads using the explicit actions and assertions in this test.
 * Steps: Follow the RR-09 - Minimum and decimal scheduling payloads flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The captured request payload matches the asserted contract; the intercepted request is not a persistent application change.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - RR-09 - Minimum and decimal scheduling payloads", async ({
  page,
}) => {
  const w = await protectAssetEditRequests(page);
  const { data } = await rates(page);
  const r = existing(data);
  for (const value of ["0.01", "2.50"])
    await submit(page, await schedule(page, r), w, r, value);
});

/**
 * Test ID: RR-10
 * Role: Admin
 * Module: Rental Rates
 * Objective: Verify RR-10 - Rate schedule cancel and reset using the explicit actions and assertions in this test.
 * Steps: Follow the RR-10 - Rate schedule cancel and reset flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - RR-10 - Rate schedule cancel and reset", async ({ page }) => {
  const w = await protectAssetEditRequests(page);
  const { data } = await rates(page);
  const r = existing(data);
  const row = rateRow(page, r);
  const original = await row.getByRole("cell").allTextContents();
  let f = await schedule(page, r);
  const originalDate = await f.date.inputValue();
  await f.rate.fill("9.99");
  await cancel(f);
  f = await schedule(page, r);
  await expect(f.date).toHaveValue(originalDate);
  await f.rate.fill("8.88");
  await f.close.click();
  await expect(f.dialog).toBeHidden();
  await expect(row.getByRole("cell")).toHaveText(original);
  expect(w).toHaveLength(0);
});

/**
 * Test ID: RR-11
 * Role: Admin
 * Module: Rental Rates
 * Objective: Verify RR-11 - Rate history action using the explicit actions and assertions in this test.
 * Steps: Follow the RR-11 - Rate history action flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Preserve the source's network mutation guard; captured or intercepted writes are not persisted.
 */
test("Admin - RR-11 - Rate history action", async ({ page }) => {
  const w = await protectAssetEditRequests(page);
  const { data } = await rates(page);
  const r = data.find((x) => x.previousRate !== null);
  if (!r) throw new Error("No historical rate fixture available");
  const before = await page.locator("body").ariaSnapshot();
  await rateRow(page, r).locator("button:has(svg.lucide-history)").click();
  await expect
    .poll(async () => await page.locator("body").ariaSnapshot())
    .not.toBe(before);
  const after = await page.locator("body").ariaSnapshot();
  console.log("RATE HISTORY:", after);
  await test
    .info()
    .attach("rate-history", { body: after, contentType: "text/plain" });
  await expect(
    page
      .getByText(/history/i)
      .filter({ visible: true })
      .first(),
  ).toBeVisible();
  expect(w).toHaveLength(0);
});

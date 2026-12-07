import { type Page, expect } from "@playwright/test";

export async function completeDriverTruckSelection(page: Page) {
  const selectTruckHeading = page.getByRole("heading", {
    name: "Select Truck",
    exact: true,
  });

  const assetsButton = page.getByRole("button", {
    name: "Assets",
    exact: true,
  });

  // Wait for truck selection or dashboard.
  await expect(selectTruckHeading.or(assetsButton).first()).toBeVisible({
    timeout: 15000,
  });

  if (await assetsButton.isVisible()) {
    console.log("Driver dashboard is already available.");
    return;
  }

  console.log("Driver truck selection is required.");

  const testTruck = process.env.DRIVER_TEST_TRUCK?.trim();

  if (!testTruck) {
    throw new Error("Missing DRIVER_TEST_TRUCK environment variable.");
  }

  // Wait for truck options to load.
  const truckOptions = page.locator('input[type="radio"][name="driver-truck"]');

  await expect(truckOptions.first()).toBeAttached({
    timeout: 15000,
  });

  // Locate the exact truck card using its visible number.
  const truckCard = page
    .locator("label")
    .filter({
      has: page.getByText(testTruck, { exact: true }),
    })
    .filter({
      has: page.locator('input[type="radio"][name="driver-truck"]'),
    });

  await expect(truckCard).toHaveCount(1);
  await expect(truckCard).toBeVisible();

  // Verify truck availability.
  await expect(truckCard.getByText("Available", { exact: true })).toBeVisible();

  // Locate the radio inside the selected card.
  const truckRadio = truckCard.locator(
    'input[type="radio"][name="driver-truck"]',
  );

  await expect(truckRadio).toBeEnabled();

  const truckId = await truckRadio.getAttribute("value");

  console.log("Selected test truck:", testTruck);
  console.log("Selected truck ID:", truckId);

  // Click the visible truck label instead of the hidden radio.
  await truckCard
    .getByText(testTruck, {
      exact: true,
    })
    .click();

  await expect(truckRadio).toBeChecked();

  console.log("Truck radio selection: PASSED");

  const continueButton = page.getByRole("button", {
    name: "Continue",
    exact: true,
  });

  await expect(continueButton).toBeEnabled();

  await continueButton.click();

  await expect(selectTruckHeading).toBeHidden({
    timeout: 15000,
  });

  await expect(assetsButton).toBeVisible({
    timeout: 15000,
  });

  console.log("Driver truck selection completed.");
  console.log("Driver dashboard loaded successfully.");
}

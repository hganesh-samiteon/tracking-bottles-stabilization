import { test, expect } from "@playwright/test";
import { fillSingleCylinderForm} from "../../../helpers/cylinder-form.helper";

/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Admin
 * Module: Single Cylinder
 * Objective: Verify inspect Single Cylinder creation API payload using the explicit actions and assertions in this test.
 * Steps: Follow the inspect Single Cylinder creation API payload flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The read-only observations and explicit readiness/data-safety assertions in this scenario are recorded; inspection alone is not full functional verification.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - inspect Single Cylinder creation API payload", async ({
  page,
}) => {
  const capturedRequests: {
    endpoint: string;
    method: string;
    payload: unknown;
  }[] = [];

  // 1. Block write requests before opening the form
  await page.context().route("**/*", async (route) => {
    const request = route.request();
    const method = request.method();
    const url = new URL(request.url());

    // Allow read-only HTTP requests
    if (["GET", "HEAD", "OPTIONS"].includes(method)) {
      await route.continue();
      return;
    }

    let payload: unknown;

    try {
      payload = request.postDataJSON();
    } catch {
      payload = request.postData();
    }

    capturedRequests.push({
      endpoint: url.pathname + url.search,
      method,
      payload,
    });

    // Prevent the write request reaching the backend
    await route.abort("blockedbyclient");
  });

  // 2. Populate the complete form
  const { dialog, cylinderData } = await fillSingleCylinderForm(page);

  console.log("\n========== EXPECTED CYLINDER DATA ==========");

  console.table(cylinderData);

  const createButton = dialog.getByRole("button", {
    name: "Create Cylinder",
    exact: true,
  });

  await expect(createButton).toBeEnabled();

  // 3. Record the request count before submission
  const requestCountBeforeSubmit = capturedRequests.length;

  // 4. Click Create Cylinder
  await createButton.click();

  // 5. Wait for a request containing both identifiers
  await expect
    .poll(
      () =>
        capturedRequests.slice(requestCountBeforeSubmit).some((request) => {
          const payload = JSON.stringify(request.payload) ?? "";

          return (
            payload.includes(cylinderData.serialNumber) &&
            payload.includes(cylinderData.barcodeNumber)
          );
        }),
      {
        timeout: 15000,
        message: "Expected a cylinder creation request",
      },
    )
    .toBe(true);

  // 6. Print captured requests after submission
  const submissionRequests = capturedRequests.slice(requestCountBeforeSubmit);

  console.log("\n========== CAPTURED WRITE REQUESTS ==========");

  console.table(
    submissionRequests.map((request) => ({
      endpoint: request.endpoint,
      method: request.method,
    })),
  );

  // 7. Identify the Cylinder creation request
  const creationRequest = submissionRequests.find((request) => {
    const payload = JSON.stringify(request.payload) ?? "";

    return (
      payload.includes(cylinderData.serialNumber) &&
      payload.includes(cylinderData.barcodeNumber)
    );
  });

  expect(creationRequest).toBeDefined();

  console.log("\n========== CYLINDER CREATION API ==========");

  console.log("Endpoint:", creationRequest?.endpoint);
  console.log("Method:", creationRequest?.method);

  console.log("\n========== CREATION PAYLOAD ==========");

  console.log(JSON.stringify(creationRequest?.payload, null, 2));

  // 8. Verify identifier values exist in the payload
  const payloadString = JSON.stringify(creationRequest?.payload);

  expect(payloadString).toContain(cylinderData.serialNumber);

  expect(payloadString).toContain(cylinderData.barcodeNumber);

  console.log("Serial Number in payload: PASSED");
  console.log("Barcode Number in payload: PASSED");

  // 9. Capture application state
  await page.screenshot({
    path: test.info().outputPath("cylinder-creation-request-blocked.png"),
    fullPage: true,
  });

  console.log("Creation request intercepted and blocked: PASSED");

  // 10. Close the form if still open
  if (await dialog.isVisible()) {
    await dialog
      .getByRole("button", {
        name: "Cancel",
        exact: true,
      })
      .click();

    await expect(dialog).not.toBeVisible();
  }

  console.log("\nSingle Cylinder API payload investigation: COMPLETED");
});

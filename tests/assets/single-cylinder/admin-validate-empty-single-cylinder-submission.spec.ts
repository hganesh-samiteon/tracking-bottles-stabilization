import { test, expect } from "@playwright/test";
import { openAddAssetForm} from "../../../helpers/cylinder-form.helper";

/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Admin
 * Module: Single Cylinder
 * Objective: Verify validate empty Single Cylinder submission using the explicit actions and assertions in this test.
 * Steps: Follow the validate empty Single Cylinder submission flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The stated validation, access, or boundary behavior matches the assertions; write-sensitive requests remain protected.
 * Data Safety: Keep the scenario read-only or retain its existing request interception; do not make persistent business-data changes.
 */
test("Admin - validate empty Single Cylinder submission", async ({ page }) => {
  const dialog = await openAddAssetForm(page);

  await dialog
    .getByRole("radio", {
      name: "Single Cylinder",
      exact: true,
    })
    .check();

  console.log("\n========== EMPTY FORM VALIDATION ==========");

  // 1. Wait for template loading to complete
  const templateDropdown = dialog.getByRole("combobox").filter({
    hasText: "Select Asset Template",
  });

  await expect(templateDropdown).toBeVisible({
    timeout: 15000,
  });

  await expect(
    dialog.getByText("Loading templates…", {
      exact: true,
    }),
  ).not.toBeVisible();

  console.log("Form loading completed");

  // 2. Locate Create Cylinder button
  const createButton = dialog.getByRole("button", {
    name: "Create Cylinder",
    exact: true,
  });

  await expect(createButton).toBeEnabled();

  // 3. Capture initial page content
  const beforeSubmission = await page.locator("body").innerText();

  // 4. Block intercepted write requests
  const blockedRequests: {
    method: string;
    endpoint: string;
  }[] = [];

  await page.context().route("**/*", async (route) => {
    const request = route.request();

    const method = request.method();

    const url = new URL(request.url());

    if (!["GET", "HEAD", "OPTIONS"].includes(method)) {
      blockedRequests.push({
        method,
        endpoint: url.pathname,
      });

      console.log("Blocked write request:", method, url.pathname);

      await route.abort();
      return;
    }

    await route.continue();
  });

  // 5. Observe dynamically displayed notifications
  await page.evaluate(() => {
    const messages: string[] = [];

    const observer = new MutationObserver((records) => {
      for (const record of records) {
        for (const node of record.addedNodes) {
          const text = node.textContent?.trim();

          if (text && text.length <= 300) {
            messages.push(text);
          }
        }
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
    });

    (window as any).__validationMessages = messages;
    (window as any).__validationObserver = observer;
  });

  // 6. Submit empty form
  await createButton.click();

  console.log("Empty form submission attempted");

  // Exploratory observation window
  await page.waitForTimeout(1500);

  // 7. Capture updated page content
  const afterSubmission = await page.locator("body").innerText();

  const beforeLines = beforeSubmission
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  const afterLines = afterSubmission
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  const newMessages = afterLines.filter((line) => !beforeLines.includes(line));

  console.log("\n========== NEW PAGE MESSAGES ==========");

  console.log(newMessages);

  // 8. Retrieve dynamically displayed messages
  const dynamicMessages = await page.evaluate(() => {
    (window as any).__validationObserver?.disconnect();

    return (window as any).__validationMessages ?? [];
  });

  console.log("\n========== DYNAMIC MESSAGES ==========");

  console.log([...new Set(dynamicMessages)]);

  // 9. Inspect toast and alert notifications
  const notifications = await page
    .locator('[role="alert"], [role="status"], [data-sonner-toast]')
    .allTextContents();

  console.log("\n========== NOTIFICATIONS ==========");

  console.log(notifications);

  // 10. Inspect invalid fields
  const invalidFields = await dialog
    .locator('[aria-invalid="true"], :invalid')
    .evaluateAll((elements) =>
      elements.map((element) => ({
        tag: element.tagName,
        placeholder: element.getAttribute("placeholder"),
        ariaInvalid: element.getAttribute("aria-invalid"),
        validationMessage: (element as HTMLInputElement).validationMessage,
      })),
    );

  console.log("\n========== INVALID FIELDS ==========");

  console.table(invalidFields);

  // 11. Inspect accessibility structure
  console.log("\n========== FORM ACCESSIBILITY ==========");

  console.log(await dialog.ariaSnapshot());

  // 12. Inspect blocked requests
  console.log("\n========== BLOCKED WRITE REQUESTS ==========");

  console.table(blockedRequests);

  // 13. Capture evidence
  await page.screenshot({
    path: test.info().outputPath("empty-cylinder-validation.png"),
    fullPage: true,
  });

  // 14. Verify known expected behavior
  await expect(dialog).toBeVisible();

  expect(
    blockedRequests,
    "Unexpected write requests during empty submission",
  ).toHaveLength(0);

  console.log("Modal remains open: PASSED");
  console.log("No intercepted write requests: PASSED");

  console.log("Mandatory-field feedback: REQUIRES REVIEW");

  await dialog
    .getByRole("button", {
      name: "Cancel",
      exact: true,
    })
    .click();

  await expect(dialog).not.toBeVisible();

  console.log("\nEmpty form investigation: COMPLETED");
});

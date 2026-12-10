import { type Page, type Locator, expect } from "@playwright/test";

export interface CylinderAssetTemplate {
  id: number;
  name: string;
  isPallet: boolean;
  active: boolean;

  assetTypeId: number;
  productId: number;
  productCode: string;
  manufacturerId: number;
  valveId: number;
  capacityId: number;

  mfgDate: string;
  lastTestDate: string;
  retestDate: string;

  assetType: {
    id: number;
    name: string;
    code: string;
  };

  manufacturer: {
    id: number;
    name: string;
    code: string;
  };

  valve: {
    id: number;
    name: string;
    code: string;
  };

  capacity: {
    id: number;
    name: string;
    code: string;
  };
}

export async function openAddAssetForm(page: Page) {
  await page.goto("/dashboard");

  await expect(page).toHaveURL(/\/dashboard/);

  const assetsButton = page.getByRole("button", {
    name: "Assets",
    exact: true,
  });

  await expect(assetsButton).toBeVisible();

  const assetsResponsePromise = page.waitForResponse(
    (response) =>
      new URL(response.url()).pathname === "/api/proxy/assets" &&
      response.request().method() === "GET",
  );

  await assetsButton.click();

  const response = await assetsResponsePromise;

  expect(response.status()).toBe(200);

  await expect(page.getByRole("table")).toBeVisible();

  const addAssetButton = page.getByRole("button", {
    name: "Add Asset",
    exact: true,
  });

  await expect(addAssetButton).toBeEnabled();

  await addAssetButton.click();

  const dialog = page.getByRole("dialog");

  await expect(dialog).toBeVisible();

  return dialog;
}

export async function getCylinderIdentifierFields(page: Page) {
  const dialog = page.getByRole("dialog");

  const textboxes = dialog.getByRole("textbox");

  await expect(textboxes).toHaveCount(7);

  const serialNumber = textboxes.nth(0);
  const barcodeNumber = textboxes.nth(1);

  await expect(serialNumber).toBeEditable();
  await expect(barcodeNumber).toBeEditable();

  return { serialNumber, barcodeNumber };
}

export async function selectCylinderDropdown(
  page: Page,
  placeholder: string,
  fieldName: string,
): Promise<string> {
  const dialog = page.getByRole("dialog");

  const escapedPlaceholder = placeholder.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  const dropdown = dialog.getByRole("combobox").filter({
    hasText: new RegExp(`^${escapedPlaceholder}\\s*▼?\\s*$`, "i"),
  });

  await expect(dropdown).toHaveCount(1);

  await expect(dropdown).toBeEnabled({
    timeout: 15000,
  });

  await dropdown.click();

  const options = page
    .getByRole("option")
    .filter({
      hasNotText: /^(Select|No |Loading)/i,
    })
    .and(
      page.locator(
        ':not([aria-disabled="true"]):not([data-disabled]):not([disabled])',
      ),
    );

  await expect(options.first()).toBeVisible({
    timeout: 15000,
  });

  const availableOptions = (await options.allTextContents()).map((value) =>
    value.trim(),
  );

  console.log(`${fieldName} options:`, availableOptions);

  const selectedValue = (await options.first().innerText()).trim();

  await options.first().click();

  const selectedDropdown = dialog.getByRole("combobox").filter({
    hasText: new RegExp(
      `^${selectedValue.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*▼?\\s*$`,
    ),
  });

  await expect(selectedDropdown).toHaveCount(1);
  await expect(selectedDropdown).toBeVisible();

  console.log(`${fieldName} selected:`, selectedValue);

  return selectedValue;
}

export async function fillSingleCylinderForm(
  page: Page,
  options: {
    skipDate?: "manufacture" | "latestTest" | "retest";
    skipDates?: ("manufacture" | "latestTest" | "retest")[];
    skipDropdown?:
      | "branch"
      | "cylinderType"
      | "productCode"
      | "manufacturer"
      | "capacity"
      | "valveSize";
  } = {},
) {
  const dialog = await openAddAssetForm(page);

  await dialog
    .getByRole("radio", {
      name: "Single Cylinder",
      exact: true,
    })
    .check();

  const timestamp = Date.now();

  const cylinderData = {
    serialNumber: `AUTO-SN-${timestamp}`,
    barcodeNumber: `BC${timestamp}`,
    branch: "",
    cylinderType: "",
    productCode: "",
    manufacturer: "",
    capacity: "",
    valveSize: "",
    ownership: "Company",
    manufactureDate: "01/15/2020",
    latestTestDate: "01/15/2025",
    retestDueDate: "01/15/2030",
    saleable: true,
    description: "Playwright automation test cylinder",
  };

  console.log("\n========== FILLING SINGLE CYLINDER FORM ==========");

  // 1. Serial Number and Barcode Number
  const { serialNumber, barcodeNumber } =
    await getCylinderIdentifierFields(page);

  await serialNumber.fill(cylinderData.serialNumber);

  await barcodeNumber.fill(cylinderData.barcodeNumber);

  await expect(serialNumber).toHaveValue(cylinderData.serialNumber);

  await expect(barcodeNumber).toHaveValue(cylinderData.barcodeNumber);

  // 2. Branch
  if (options.skipDropdown !== "branch") {
    cylinderData.branch = await selectCylinderDropdown(
      page,
      "Select branch",
      "Branch",
    );
  } else {
    console.log("Branch intentionally left unselected");
  }

  // 3. Cylinder Type
  if (options.skipDropdown !== "cylinderType") {
    cylinderData.cylinderType = await selectCylinderDropdown(
      page,
      "Select cylinder type",
      "Cylinder Type",
    );
  } else {
    console.log("Cylinder Type intentionally left unselected");
  }

  // 4. Product Code
  if (
    options.skipDropdown !== "productCode" &&
    options.skipDropdown !== "cylinderType"
  ) {
    cylinderData.productCode = await selectCylinderDropdown(
      page,
      "Select product code",
      "Product Code",
    );
  } else {
    console.log("Product Code intentionally left unselected");
  }

  // 5. Manufacturer
  if (options.skipDropdown !== "manufacturer") {
    cylinderData.manufacturer = await selectCylinderDropdown(
      page,
      "Select manufacturer",
      "Manufacturer",
    );
  } else {
    console.log("Manufacturer intentionally left unselected");
  }

  // 6. Capacity
  if (options.skipDropdown !== "capacity") {
    cylinderData.capacity = await selectCylinderDropdown(
      page,
      "Select capacity",
      "Capacity",
    );
  } else {
    console.log("Capacity intentionally left unselected");
  }

  // 7. Valve Size
  if (options.skipDropdown !== "valveSize") {
    cylinderData.valveSize = await selectCylinderDropdown(
      page,
      "Select valve size",
      "Valve Size",
    );
  } else {
    console.log("Valve Size intentionally left unselected");
  }

  // 8. Ownership
  const ownership = dialog.locator("input[readonly]");

  await expect(ownership).toHaveValue("Company");
  await expect(ownership).not.toBeEditable();

  // 9. Date fields
  const dateInputs = dialog.getByPlaceholder("MM/DD/YYYY");

  await expect(dateInputs).toHaveCount(3);

  const dateFields = [
    {
      key: "manufacture",
      value: cylinderData.manufactureDate,
    },
    {
      key: "latestTest",
      value: cylinderData.latestTestDate,
    },
    {
      key: "retest",
      value: cylinderData.retestDueDate,
    },
  ];

  for (const [index, dateField] of dateFields.entries()) {
    const input = dateInputs.nth(index);

    if (
      options.skipDate === dateField.key ||
      options.skipDates?.some((date) => date === dateField.key)
    ) {
      const actualValue = await input.inputValue();

      console.log(
        `${dateField.key} intentionally untouched. ` +
        `Current value: ${actualValue || "(empty)"}`
      );

      continue;
    }

    await input.fill(dateField.value);
    await input.blur();

    await expect(input).toHaveValue(dateField.value);
  }

  // 10. Saleable Cylinder
  const saleableCheckbox = dialog.getByRole("checkbox");

  await expect(saleableCheckbox).toHaveCount(1);

  await saleableCheckbox.check();

  await expect(saleableCheckbox).toBeChecked();

  // 11. Description
  const description = dialog.getByRole("textbox").nth(6);

  await description.fill(cylinderData.description);

  await expect(description).toHaveValue(cylinderData.description);

  // 12. Return completed form and test data
  return {
    dialog,
    cylinderData,
  };
}
export function convertToApiDate(date: string): string {
  const [month, day, year] = date.split("/");

  return `${year}-${month}-${day}`;
}

export function convertToUiDate(apiDate: string): string {
  const [year, month, day] = apiDate.split("T")[0].split("-");

  return `${month}/${day}/${year}`;
}

export async function validateCylinderTemplateFields(
  page: Page,
  template: CylinderAssetTemplate,
) {
  const dialog = page.getByRole("dialog");

  const dropdowns = dialog.getByRole("combobox");

  await expect(dropdowns).toHaveCount(7);

  const dropdownExpectations = [
    {
      field: "Asset Template",
      index: 0,
      expected: template.name,
    },
    {
      field: "Cylinder Type",
      index: 2,
      expected: template.assetType.name,
    },
    {
      field: "Product Code",
      index: 3,
      expected: template.productCode,
    },
    {
      field: "Manufacturer",
      index: 4,
      expected: template.manufacturer.name,
    },
    {
      field: "Capacity",
      index: 5,
      expected: template.capacity.name,
    },
    {
      field: "Valve Size",
      index: 6,
      expected: template.valve.code,
    },
  ];

  const results: {
    template: string;
    field: string;
    expected: string;
    actual: string;
    status: string;
  }[] = [];

  // Validate dropdown values
  for (const item of dropdownExpectations) {
    const dropdown = dropdowns.nth(item.index);

    const escapedValue = item.expected.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    await expect
      .soft(dropdown, `${template.name} - ${item.field}`)
      .toHaveText(new RegExp(`^${escapedValue}\\s*▼?\\s*$`, "i"), {
        timeout: 5000,
      });

    const actual = (await dropdown.innerText()).replace(/▼/g, "").trim();

    results.push({
      template: template.name,
      field: item.field,
      expected: item.expected,
      actual,
      status:
        actual.toLowerCase() === item.expected.toLowerCase() ? "PASS" : "FAIL",
    });
  }

  // Validate date values
  const dateInputs = dialog.getByPlaceholder("MM/DD/YYYY");

  await expect(dateInputs).toHaveCount(3);

  const dateExpectations = [
    {
      field: "Manufacture Date",
      expected: convertToUiDate(template.mfgDate),
    },
    {
      field: "Latest Test Date",
      expected: convertToUiDate(template.lastTestDate),
    },
    {
      field: "Retest Due Date",
      expected: convertToUiDate(template.retestDate),
    },
  ];

  for (const [index, item] of dateExpectations.entries()) {
    const input = dateInputs.nth(index);

    await expect
      .soft(input, `${template.name} - ${item.field}`)
      .toHaveValue(item.expected);

    const actual = await input.inputValue();

    results.push({
      template: template.name,
      field: item.field,
      expected: item.expected,
      actual,
      status: actual === item.expected ? "PASS" : "FAIL",
    });
  }

  return results;
}

export async function changeTemplateDropdown(
  page: Page,
  index: number,
  fieldName: string,
) {
  const dialog = page.getByRole("dialog");

  const dropdown = dialog.getByRole("combobox").nth(index);

  await expect(dropdown).toBeEnabled();

  const originalValue = (await dropdown.innerText()).replace(/▼/g, "").trim();

  await dropdown.click();

  const options = page.getByRole("option");

  await expect(options.first()).toBeVisible();

  const availableOptions: string[] = [];

  for (const option of await options.all()) {
    const text = (await option.innerText()).trim();

    if (
      (await option.isEnabled()) &&
      text &&
      !/^(Select|No |Loading)/i.test(text)
    ) {
      availableOptions.push(text);
    }
  }

  const alternative = availableOptions.find(
    (value) => value.toLowerCase() !== originalValue.toLowerCase(),
  );

  console.log(`${fieldName} options:`, availableOptions);

  if (!alternative) {
    await page.keyboard.press("Escape");

    return {
      field: fieldName,
      original: originalValue,
      expected: "(no alternative)",
      actual: originalValue,
      status: "SKIPPED",
    };
  }

  await page
    .getByRole("option", {
      name: alternative,
      exact: true,
    })
    .click();

  const escapedValue = alternative.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  await expect
    .soft(dropdown)
    .toHaveText(new RegExp(`^${escapedValue}\\s*▼?\\s*$`, "i"));

  const actualValue = (await dropdown.innerText()).replace(/▼/g, "").trim();

  return {
    field: fieldName,
    original: originalValue,
    expected: alternative,
    actual: actualValue,
    status: actualValue === alternative ? "PASS" : "FAIL",
  };
}

import { expect, type Page } from "@playwright/test";

import {
  openAddAssetForm,
  selectCylinderDropdown,
} from "./cylinder-form.helper";

export type PalletMandatoryField =
  | "serialNumber"
  | "barcodeNumber"
  | "branch"
  | "assetType"
  | "manufacturer";

export async function openPalletForm(page: Page) {
  const dialog = await openAddAssetForm(page);

  await dialog
    .getByRole("radio", {
      name: "Pallet",
      exact: true,
    })
    .check();

  await expect(
    dialog.getByRole("heading", {
      name: "Create Pallet",
      exact: true,
    }),
  ).toBeVisible();

  return dialog;
}

export async function fillPalletForm(
  page: Page,
  options: {
    skipField?: PalletMandatoryField;
  } = {},
) {
  const dialog = await openPalletForm(page);

  const timestamp = Date.now();

  const palletData = {
    serialNumber: `AUTO-PL-${timestamp}`,
    barcodeNumber: `PL${timestamp}`,
    branch: "",
    assetType: "",
    manufacturer: "",
    ownership: "Company",
    description: "Playwright automation test Pallet",
  };

  const textboxes = dialog.getByRole("textbox");

  await expect(textboxes).toHaveCount(4);

  const serialNumber = textboxes.nth(0);
  const barcodeNumber = textboxes.nth(1);
  const ownership = textboxes.nth(2);
  const description = textboxes.nth(3);

  console.log("\n========== FILLING PALLET FORM ==========");

  // 1. Serial Number
  if (options.skipField !== "serialNumber") {
    await serialNumber.fill(palletData.serialNumber);
    await serialNumber.blur();

    await expect(serialNumber).toHaveValue(palletData.serialNumber);
  } else {
    console.log("Serial Number intentionally skipped");
  }

  // 2. Barcode Number
  if (options.skipField !== "barcodeNumber") {
    await barcodeNumber.fill(palletData.barcodeNumber);
    await barcodeNumber.blur();

    await expect(barcodeNumber).toHaveValue(palletData.barcodeNumber);
  } else {
    console.log("Barcode Number intentionally skipped");
  }

  // 3. Branch
  if (options.skipField !== "branch") {
    palletData.branch = await selectCylinderDropdown(
      page,
      "Select branch",
      "Branch",
    );
  } else {
    console.log("Branch intentionally skipped");
  }

  // 4. Asset Type
  if (options.skipField !== "assetType") {
    palletData.assetType = await selectCylinderDropdown(
      page,
      "Select asset type",
      "Asset Type",
    );
  } else {
    console.log("Asset Type intentionally skipped");
  }

  // 5. Manufacturer
  if (options.skipField !== "manufacturer") {
    palletData.manufacturer = await selectCylinderDropdown(
      page,
      "Select manufacturer",
      "Manufacturer",
    );
  } else {
    console.log("Manufacturer intentionally skipped");
  }

  // 6. Ownership
  await expect(ownership).toHaveValue("Company");

  await expect(ownership).not.toBeEditable();

  // 7. Description
  await description.fill(palletData.description);

  await expect(description).toHaveValue(palletData.description);

  // 8. Return reusable form references
  return {
    dialog,
    palletData,
    serialNumber,
    barcodeNumber,
    ownership,
    description,
  };
}

export type PalletTemplateMandatoryField =
  | "templateName"
  | "assetType"
  | "manufacturer";

export async function openPalletTemplateForm(page: Page) {
  const dialog = await openPalletForm(page);

  await dialog
    .getByRole("button", {
      name: "Create asset template",
      exact: true,
    })
    .click();

  const templateDialog = page.getByRole("dialog");

  await expect(
    templateDialog.getByRole("heading", {
      name: "Create Asset Template",
      exact: true,
    }),
  ).toBeVisible();

  await expect(
    templateDialog.getByRole("radio", {
      name: "Pallet",
      exact: true,
    }),
  ).toBeChecked();

  return templateDialog;
}

export async function fillPalletTemplateForm(
  page: Page,
  options: {
    skipFields?: PalletTemplateMandatoryField[];
  } = {},
) {
  const dialog = await openPalletTemplateForm(page);

  const skipFields = options.skipFields ?? [];

  const templateData = {
    name: `AUTO-PL-TEMPLATE-${Date.now()}`,
    assetType: "",
    manufacturer: "",
  };

  const templateName = dialog.getByRole("textbox");

  const dropdowns = dialog.getByRole("combobox");

  await expect(templateName).toHaveCount(1);
  await expect(dropdowns).toHaveCount(2);

  console.log("\n========== FILLING PALLET TEMPLATE ==========");

  // 1. Template Name
  if (!skipFields.includes("templateName")) {
    await templateName.fill(templateData.name);

    await templateName.blur();

    await expect(templateName).toHaveValue(templateData.name);
  } else {
    await expect(templateName).toHaveValue("");

    console.log("Template Name intentionally skipped");
  }

  // 2. Asset Type
  if (!skipFields.includes("assetType")) {
    templateData.assetType = await selectCylinderDropdown(
      page,
      "Select asset type",
      "Asset Type",
    );
  } else {
    console.log("Asset Type intentionally skipped");
  }

  // 3. Manufacturer
  if (!skipFields.includes("manufacturer")) {
    templateData.manufacturer = await selectCylinderDropdown(
      page,
      "Select manufacturer",
      "Manufacturer",
    );
  } else {
    console.log("Manufacturer intentionally skipped");
  }

  return {
    dialog,
    templateData,
    templateName,
    dropdowns,
  };
}

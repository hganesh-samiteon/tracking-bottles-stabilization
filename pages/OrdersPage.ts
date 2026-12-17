import { type Locator, type Page } from "@playwright/test";

export class OrdersPage {
  readonly main: Locator;

  constructor(readonly page: Page) {
    this.main = page.getByRole("main");
  }

  async openOrdersNavigation() {
    await this.page
      .getByRole("navigation")
      .getByRole("button", { name: "Orders", exact: true })
      .click();
  }

  async openOrderList() {
    await this.page
      .getByRole("navigation")
      .getByRole("button", { name: "Order List", exact: true })
      .click();
  }

  async searchOrder(number: string) {
    await this.main.getByRole("searchbox").fill(number);
  }

  async openPartialDeliveredFilter() {
    await this.main.getByRole("button", { name: /^Filters\b/ }).click();
    const dialog = this.page.getByRole("dialog", {
      name: "Filter Orders",
      exact: true,
    });
    await dialog.getByRole("combobox").nth(1).click();
    await this.page
      .getByRole("option", { name: "Partial Delivered", exact: true })
      .click();
    return dialog.getByRole("button", {
      name: "Apply Filters",
      exact: true,
    });
  }

  orderCell(number: string) {
    return this.main.getByRole("cell", { name: number, exact: true });
  }
}

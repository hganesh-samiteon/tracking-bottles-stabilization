import { type Page, type Locator, expect } from "@playwright/test";

export class DashboardPage {
  readonly page: Page;
  readonly orderSummary: Locator;
  readonly dateFilter: Locator;

  constructor(page: Page) {
    this.page = page;

    this.orderSummary = page.getByText("Today's Order Summary", {
      exact: true,
    });

    this.dateFilter = page.getByText("Last 7 Days", { exact: true }).first();
  }

  async verifyDashboardLoaded() {
    await expect(this.page).toHaveURL(/\/dashboard/);
    await expect(this.orderSummary).toBeVisible();
    await expect(this.dateFilter).toBeVisible();
  }
}

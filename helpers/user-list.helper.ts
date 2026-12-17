import { expect, type Page } from "@playwright/test";

import { protectAssetEditRequests } from "./asset-edit.helper";

export * from "./users.shared.helper";

export async function safe(page: Page, action: () => Promise<void>) {
  const writes = await protectAssetEditRequests(page);
  try {
    await action();
  } finally {
    const unexpected = writes.filter(
      (write) =>
        !(
          write.origin === "https://events.mapbox.com" &&
          write.endpoint === "/events/v2" &&
          write.method === "POST"
        ),
    );
    console.log("UNEXPECTED WRITE COUNT:", unexpected.length);
    expect.soft(unexpected).toHaveLength(0);
  }
}

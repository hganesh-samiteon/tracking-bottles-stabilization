import { test, expect } from "@playwright/test";
import "dotenv/config";

// Configuration test: Verifies the shared test email and password environment variables are both set.
test("test credentials should be configured", async () => {
  expect(process.env.TEST_EMAIL).toBeTruthy();
  expect(process.env.TEST_PASSWORD).toBeTruthy();
});

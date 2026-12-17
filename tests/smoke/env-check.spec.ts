import { test, expect } from "@playwright/test";
import "dotenv/config";

// Configuration test: Verifies the shared test email and password environment variables are both set.
/**
 * Test ID: See the generated title or parameterized scenario data
 * Role: Unauthenticated or framework scenario; see its Playwright project
 * Module: Smoke
 * Objective: Verify test credentials should be configured using the explicit actions and assertions in this test.
 * Steps: Follow the test credentials should be configured flow implemented below; parameterized cases apply their declared inputs and role-specific data.
 * Expected Result: The behavior stated by this scenario matches its explicit UI/API assertions; no successful persistence is implied by an intercepted request.
 * Data Safety: Keep this scenario read-only or limited to local authentication state; do not make persistent business-data changes.
 */
test("test credentials should be configured", async () => {
  expect(process.env.TEST_EMAIL).toBeTruthy();
  expect(process.env.TEST_PASSWORD).toBeTruthy();
});

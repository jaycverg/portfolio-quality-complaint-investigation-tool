import { test, expect } from "@playwright/test";

/**
 * Single smoke spec: boots the dev server (see playwright.config.ts webServer)
 * and asserts the app renders seeded data and that drilling into a complaint
 * shows the lifecycle tabs. Run `npm run db:push && npm run db:seed` first.
 */
test.describe("Quality Complaint tool — smoke", () => {
  test("dashboard renders seeded StatCards and attention queue", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("h1")).toHaveText("Quality Dashboard");
    await expect(page.getByText("Open complaints")).toBeVisible();
    await expect(page.getByText("Breached SLA")).toBeVisible();
    // The seeded attention queue should link to at least one complaint.
    await expect(page.locator('a:has-text("Open →")').first()).toBeVisible();
  });

  test("complaint queue lists seeded complaints", async ({ page }) => {
    await page.goto("/complaints");
    await expect(page.locator("h1")).toHaveText("Complaint Queue");
    // Seeded refs follow the QC-2026-#### pattern.
    await expect(page.getByText(/QC-2026-\d{4}/).first()).toBeVisible();
  });

  test("complaint detail shows lifecycle tabs", async ({ page }) => {
    await page.goto("/complaints");
    await page.locator('a:has-text("Open →")').first().click();
    await expect(page).toHaveURL(/\/complaints\/.+/);
    for (const tab of ["Details", "Triage", "Investigation", "CAPA", "Response", "Audit"]) {
      await expect(page.getByRole("button", { name: tab }).first()).toBeVisible();
    }
    // The audit tab renders the append-only history.
    await page.getByRole("button", { name: "Audit" }).first().click();
    await expect(page.getByText("Audit trail")).toBeVisible();
  });
});

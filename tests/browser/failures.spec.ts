import { test, expect } from "@playwright/test";

test("one request on duplicate click, retry after disconnection, quota-safe editing", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException("Quota", "QuotaExceededError");
    };
  });
  let count = 0;
  await page.route("**/api/analyze", async (route) => {
    count++;
    if (count === 1) await route.abort("connectionreset");
    else await route.continue();
  });
  await page.on("dialog", (dialog) => dialog.accept());
  await page.goto("/workspace");
  await page.getByText("Load example").click();
  const button = page.getByRole("button", { name: "Analyse request" });
  await expect(button).toBeEnabled();
  await button.evaluate((element) => {
    (element as HTMLButtonElement).click();
    (element as HTMLButtonElement).click();
  });
  await expect(page.getByRole("status")).toContainText(
    "Connection interrupted",
  );
  expect(count).toBe(1);
  await expect(page.locator("#request")).toHaveValue(
    "Build a modern website quickly.",
  );
  await page.getByRole("button", { name: "Retry analysis" }).click();
  await page.getByText("Save on this device").click();
  await expect(page.getByRole("status")).toContainText(
    "Storage unavailable or full",
  );
  await expect(page.getByText("Copy all")).toBeEnabled();
  expect(count).toBe(2);
});

for (const available of [true, false]) {
  test(
    "Gemini disclosure and manual recovery with " +
      (available ? "rate limiting" : "no key"),
    async ({ page }) => {
      await page.route("**/api/health", (route) =>
        route.fulfill({ json: { mode: "live", available } }),
      );
      await page.route("**/api/analyze", (route) =>
        route.fulfill({
          status: 429,
          json: { message: "Gemini rate limit reached." },
        }),
      );
      await page.goto("/workspace");
      await page.locator("#request").fill("Build a booking form.");
      const button = page.getByRole("button", { name: "Analyse request" });
      if (available) {
        await expect(
          page.getByText(/sends the request to Google Gemini/),
        ).toBeVisible();
        await button.click();
        await expect(page.getByRole("status")).toContainText(
          "Gemini rate limit",
        );
      } else {
        await expect(page.getByText(/Set the Gemini API key/)).toBeVisible();
        await expect(button).toBeDisabled();
      }
      await page.getByRole("button", { name: "Review manually" }).click();
      await expect(page.locator(".source")).toHaveText("Build a booking form.");
      await page.getByText("Add client reply").click();
      if (available)
        await expect(page.getByRole("dialog")).toContainText("Google Gemini");
      await expect(page.getByText("Propose manually")).toBeEnabled();
    },
  );
}

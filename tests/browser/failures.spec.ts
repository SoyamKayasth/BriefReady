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
  await page.goto("/");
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

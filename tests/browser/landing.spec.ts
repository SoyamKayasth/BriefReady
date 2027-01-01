import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
for (const width of [360, 1440]) {
  test(
    "landing links navigate to a separate workspace without submitting at " +
      width,
    async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      let sent = 0;
      page.on("request", (r) => {
        if (r.method() === "POST") sent++;
      });
      await page.goto("/");
      await page.evaluate(() => document.fonts.ready.then(() => true));
      await page.screenshot({
        animations: "disabled",
        path: "test-results/landing-" + width + ".png",
      });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      if (width === 1440) {
        expect(
          (await new AxeBuilder({ page }).analyze()).violations.map((v) => [
            v.id,
            v.nodes[0].target,
          ]),
        ).toEqual([]);
        await page.getByRole("link", { name: "FAQ" }).click();
        await page.locator("summary").first().click();
        await expect(page.locator("details[open] p")).toBeVisible();
        await page.getByText("Back to top").click();
      }
      await expect(page.locator("#request")).toHaveCount(0);
      for (const name of ["Analyse a Requirement", "Open workspace"]) {
        await page.getByRole("link", { name, exact: true }).click();
        await expect(page).toHaveURL(/\/workspace$/);
        await expect(page.locator("#request")).toHaveValue("");
        await expect(page.locator(".landing")).toHaveCount(0);
        await page.reload();
        await expect(page.locator("#request")).toBeVisible();
        await page.goBack();
        await expect(
          page.getByText("Analyse a Requirement", { exact: true }),
        ).toBeVisible();
      }
      await page.getByRole("link", { name: "Try an Example" }).click();
      await expect(page).toHaveURL(/\/workspace\?example=1$/);
      await expect(page.locator("#request")).toHaveValue(
        "Build a modern website quickly.",
      );
      expect(sent).toBe(0);
      await page.getByText("Review manually", { exact: true }).click();
      await expect(
        page.getByRole("heading", { name: "Request review" }),
      ).toBeInViewport();
    },
  );
}

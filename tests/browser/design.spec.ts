import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

async function audit(page: Page) {
  const result = await new AxeBuilder({ page }).analyze();
  expect
    .soft(
      result.violations.map((v) => [
        v.id,
        v.nodes.map((n) => [n.target, n.failureSummary]).slice(0, 3),
      ]),
    )
    .toEqual([]);
}
async function fit(page: Page, width: number) {
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(width);
}
for (const width of [360, 768, 1024, 1440]) {
  test("responsive analysis and theme " + width, async ({ page: p }) => {
    test.setTimeout(80000);
    await p.setViewportSize({ width, height: 900 });
    await p.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
    await p.goto("/");
    await p.getByRole("button", { name: "Dark mode" }).click();
    await p.getByText("as soon as possible", { exact: true }).click();
    await expect(p.locator(".sampleResult")).toContainText("What date");
    await p.getByRole("button", { name: "Questions", exact: true }).click();
    await expect(p.locator(".sampleResult")).toContainText("photos and copy");
    await fit(p, width);
    if (width === 1024) await audit(p);
    await p.getByRole("link", { name: "Analyse a Requirement" }).click();
    await expect(p.getByRole("button", { name: "Dark mode" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await fit(p, width);
    if (width === 360) await audit(p);
    await p
      .locator("#request")
      .fill("Build three pages: Home, Menu and Contact. No login.");
    await expect(p.getByText("Analyse request")).toBeEnabled();
    await p.locator("#request").press("Control+Enter");
    await expect(p.locator(".totals b")).toHaveText(["2", "1", "0", "0", "1"]);
    await p
      .getByRole("button", { name: "Filter Excluded requirements" })
      .click();
    await expect(p.locator(".finding")).toHaveCount(1);
    await expect(p.locator(".finding")).toContainText("No login");
    await fit(p, width);
    await p.getByText("Show all", { exact: true }).click();
    await p.evaluate(() => document.fonts.ready.then(() => true));
    await p.screenshot({
      path: "test-results/dark-" + width + ".png",
      animations: "disabled",
    });
    if (width === 1024) await audit(p);
    if (width > 800) {
      await p.getByText("Hide source").click();
      await expect(p.locator("aside")).toBeHidden();
      await p.getByText("Evidence", { exact: true }).first().click();
      await expect(p.locator("aside mark")).toHaveText(
        "Build three pages: Home, Menu and Contact",
      );
    }
    await p.getByText("Brief & checklist").click();
    await fit(p, width);
    await p.locator(".check input").check();
    await expect(p.getByText("1 of 1 complete")).toBeVisible();
    await p.getByText("Undo", { exact: true }).click();
    await expect(p.locator(".check input")).not.toBeChecked();
    await p.getByText("Redo", { exact: true }).click();
    await expect(p.locator(".check input")).toBeChecked();
    await p.getByText("Edit inline").first().click();
    await p.getByLabel("Field", { exact: true }).fill("Page plan");
    await p.locator(".inlineEdit input[type=checkbox]").check();
    await p.getByText("Save detail").click();
    await expect(
      p.locator(".entry").filter({ hasText: "Page plan" }),
    ).toHaveCount(1);
    await p.getByText("Questions", { exact: true }).click();
    await expect(p.getByText("No open questions.")).toBeVisible();
    await p.getByRole("button", { name: "System mode" }).click();
    await expect(p.locator("html")).toHaveCSS("color-scheme", "light");
  });
}
test("privacy, templates, question filters and individual copying", async ({
  page: p,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  p.on("dialog", (d) => d.accept());
  await p.goto("/workspace");
  for (const type of [
    "Website",
    "Mobile app",
    "E-commerce",
    "UI/UX design",
    "Software",
  ]) {
    await p.getByRole("button", { name: type, exact: true }).click();
    await expect(p.locator("#request")).not.toHaveValue("");
    await p.getByText("Clear", { exact: true }).click();
  }
  await p.evaluate(() =>
    navigator.clipboard.writeText("Build a modern website quickly."),
  );
  await p.getByText("Paste", { exact: true }).click();
  await expect(p.locator("#request")).toHaveValue(
    "Build a modern website quickly.",
  );
  await p.getByText("Analyse request").click();
  await p.getByText("Questions", { exact: true }).click();
  await p
    .locator(".results")
    .getByRole("button", { name: "Missing", exact: true })
    .click();
  await expect(p.locator("article")).toHaveCount(4);
  await p
    .locator("article textarea")
    .first()
    .fill("Which features do you want?");
  await p.locator("article textarea").first().blur();
  await p
    .getByRole("button", { name: "Copy question", exact: true })
    .first()
    .click();
  expect(await p.evaluate(() => navigator.clipboard.readText())).toBe(
    "Which features do you want?",
  );
  await p.getByText("Add answer").first().click();
  await expect(p.getByRole("dialog")).toBeVisible();
  await p.keyboard.press("Escape");
  await p.getByText("Brief & checklist").click();
  await p.getByText("Copy section").first().click();
  expect(await p.evaluate(() => navigator.clipboard.readText())).toContain(
    "Build a website",
  );
});
test("comparison summary and side by side decisions", async ({ page: p }) => {
  await p.goto("/workspace");
  await p.locator("#request").fill("Build three pages.");
  await p.getByText("Analyse request").click();
  await p.getByText("Add client reply").click();
  await p
    .locator("dialog textarea")
    .fill("Make that five pages. I will send the photos.");
  await p.getByText("Compare reply").click();
  await expect(p.locator(".comparison")).toHaveCount(2);
  await p.getByText("Accept", { exact: true }).first().click();
  await p.getByText("Leave open", { exact: true }).last().click();
  await expect(p.locator("dialog .notice")).toContainText(
    "1 accepted · 0 omitted · 1 left open",
  );
  await audit(p);
  await p.getByText("Apply choices").click();
  await expect(p.getByText("Review pending reply")).toBeVisible();
  await p.getByRole("button", { name: "Reply 1", exact: true }).click();
  await expect(p.locator(".source")).toContainText("five pages");
  await p.getByText("Undo", { exact: true }).click();
  await expect(p.locator(".source")).toContainText("three pages");
  await p.getByText("Redo", { exact: true }).click();
  await expect(p.getByText("Review pending reply")).toBeVisible();
});

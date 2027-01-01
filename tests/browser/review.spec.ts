import { test, expect } from "@playwright/test";
test("manual evidence and copy", async ({ page: p, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await p.goto("/workspace");
  await p.locator("#request").fill("Build a website. No login.");
  await p.getByRole("button", { name: "Review manually" }).click();
  await p.getByText("Add detail", { exact: true }).click();
  await p.getByLabel("Field").fill("Website");
  await p.getByLabel("Find exact").fill("Build a website");
  await p.getByRole("checkbox").check();
  await p.getByText("Save detail").click();
  await p.getByText("Evidence", { exact: true }).click();
  await expect(p.locator("aside mark")).toHaveText("Build a website");
  await p.getByText("Edit", { exact: true }).click();
  await p.getByLabel("Value").fill("Secret extra");
  await p.getByRole("checkbox").check();
  await p.getByText("Save detail").click();
  await expect(p.locator("aside")).toContainText("Added by user");
  await p.getByText("Copy all").click();
  await expect(p.getByRole("status")).toContainText("Copied");
  expect(
    (await p.evaluate(() => navigator.clipboard.readText())).replaceAll(
      "\r",
      "",
    ),
  ).toBe("Scope\nWebsite — Build a website\n\nChecklist\n[ ] Build a website");
});

import AxeBuilder from "@axe-core/playwright";
for (const width of [360, 768, 1440, 720]) {
  test("review at " + width, async ({ page: p }) => {
    await p.setViewportSize({ width, height: 850 });
    await p.goto("/workspace");
    await expect(p.getByText("Analyse request")).toBeEnabled();
    if (width === 1440)
      await p.screenshot({
        animations: "disabled",
        path: "test-results/intake.png",
      });
    await p.getByText("Load example").press("Enter");
    expect(
      await p.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    await p.getByText("Analyse request").press("Enter");
    const proof = p.getByText("Evidence", { exact: true }).first();
    await proof.press("Enter");
    if (width <= 800) {
      await expect(p.locator("dialog mark")).toHaveText(
        "Build a modern website",
      );
      await p.keyboard.press("Escape");
      await expect(proof).toBeFocused();
    }
    expect(
      await p.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    if (width === 1440) {
      await p.screenshot({
        animations: "disabled",
        path: "test-results/review.png",
      });
      const result = await new AxeBuilder({ page: p }).analyze();
      expect(result.violations.map((v) => [v.id, v.nodes[0].target])).toEqual(
        [],
      );
    }
    await p.getByText("Questions", { exact: true }).click();
    await expect(p.locator("article")).toHaveCount(5);
    expect(await p.evaluate(() => localStorage.length)).toBe(0);
  });
}
test("reply, save, resume, clear", async ({ page: p }) => {
  p.on("dialog", (d) => d.accept());
  await p.goto("/workspace");
  await p.locator("#request").fill("Build three pages.");
  await p.getByText("Analyse request").click();
  await p.getByText("Add client reply").click();
  await p
    .locator("dialog textarea")
    .fill("Make that five pages. I will send the photos.");
  await p.getByText("Compare reply").click();
  await p.getByText("Reject", { exact: true }).first().click();
  await p.getByText("Accept", { exact: true }).last().click();
  await p.getByText("Apply choices").click();
  await p.getByText("Save on this device").click();
  await p.reload();
  await p.getByText("Resume").click();
  await p.getByText("Brief & checklist").click();
  await expect(p.locator("main")).toContainText("I will send the photos");
  await expect(p.locator("main")).not.toContainText("five pages");
  await expect(p.getByRole("checkbox")).toHaveCount(1);
  await p.getByText("Clear", { exact: true }).click();
  await p.reload();
  expect(await p.evaluate(() => localStorage.length)).toBe(0);
});
test("corruption and clipboard fallback", async ({ page: p }) => {
  await p.addInitScript(() => {
    localStorage.setItem("briefready.v1", "{");
    Object.defineProperty(navigator, "clipboard", { value: undefined });
  });
  await p.goto("/workspace");
  await expect(p.getByText(/draft is invalid/)).toBeVisible();
  await p.getByText("Load example").click();
  await p.getByText("Analyse request").click();
  await p.getByText("Copy all").click();
  await expect(p.locator("dialog textarea")).toHaveValue(/Checklist/);
});
test("cancel discards late analysis", async ({ page: p }) => {
  let requests = 0;
  await p.route("**/api/analyze", async (route) => {
    requests++;
    await new Promise((r) => setTimeout(r, 500));
    await route.fulfill({ json: { revision: 0, findings: [] } });
  });
  p.on("dialog", (d) => d.accept());
  await p.goto("/workspace");
  await p.getByText("Load example").click();
  await p.getByText("Analyse request").click();
  await p.getByText("Clear", { exact: true }).click();
  await p.waitForTimeout(700);
  await expect(p.locator("#request")).toHaveValue("");
  expect(requests).toBe(1);
});
test("blocked storage leaves manual path usable", async ({ page: p }) => {
  await p.addInitScript(() =>
    Object.defineProperty(window, "localStorage", {
      get() {
        throw Error();
      },
    }),
  );
  await p.goto("/workspace");
  await expect(p.getByText(/storage is blocked/)).toBeVisible();
  await p.locator("#request").fill("Build a site.");
  await p.getByRole("button", { name: "Review manually" }).click();
  await expect(p.getByText("Request review")).toBeVisible();
});

test("judge flow leaves timing open and keeps three pages", async ({
  page: p,
}) => {
  await p.goto("/workspace");
  await p.getByText("Load example").click();
  await p.getByText("Analyse request").click();
  for (const message of [
    "Home, Menu and Contact only.",
    "Add a gallery and a blog.",
  ]) {
    await p.getByText("Add client reply").click();
    await p.locator("dialog textarea").fill(message);
    await p.getByText("Compare reply").click();
    await p.getByText("Accept", { exact: true }).click();
    await p.getByText("Apply choices").click();
  }
  await p.getByText("Brief & checklist").click();
  await expect(p.locator("main")).toContainText(
    "3 pages (Home, Menu and Contact)",
  );
  await expect(p.locator("main")).toContainText(
    "Launch date — To be confirmed",
  );
  await p.getByText("Questions", { exact: true }).click();
  await expect(p.locator("article textarea").first()).toHaveValue(
    /pages or sections/,
  );
});
test("fabricated proof falls back to manual without losing the request", async ({
  page: p,
}) => {
  await p.goto("/workspace");
  await p.locator("#request").fill("Build a portfolio.");
  await p.getByText("Analyse request").click();
  await expect(p.getByRole("status")).toContainText("Could not verify");
  await p.getByRole("button", { name: "Review manually" }).click();
  await expect(p.locator(".source")).toHaveText("Build a portfolio.");
  await expect(p.getByText("Copy all")).toBeDisabled();
});

test("editing accepted reply evidence survives save and resume", async ({
  page: p,
}) => {
  p.on("dialog", (d) => d.accept());
  await p.goto("/workspace");
  await p.locator("#request").fill("Build a website.");
  await p.getByRole("button", { name: "Review manually" }).click();
  await p.getByText("Add client reply").click();
  await p.locator("dialog textarea").fill("Build a contact form.");
  await p.getByText("Propose manually").click();
  const editor = p.getByRole("dialog", { name: "Propose a change" });
  await editor.getByLabel("Field").fill("Form");
  await editor.getByLabel("Find exact").fill("Build a contact form");
  await editor.getByRole("checkbox").check();
  await editor.getByText("Save detail").click();
  await p.getByText("Accept", { exact: true }).click();
  await p.getByText("Apply choices").click();
  await p.getByText("Edit", { exact: true }).click();
  await p.getByLabel("Field").fill("Contact");
  await p.getByRole("checkbox").check();
  await p.getByText("Save detail").click();
  await p.getByText("Save on this device").click();
  await p.reload();
  await p.getByText("Resume").click();
  await p.getByText("Brief & checklist").click();
  await expect(
    p.getByRole("checkbox", { name: "Build a contact form" }),
  ).toBeVisible();
});

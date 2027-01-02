import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { strFromU8, unzipSync } from "fflate";
import AxeBuilder from "@axe-core/playwright";
test("local Unicode downloads after resume contain only the reviewed copy", async ({
  page: p,
}) => {
  test.setTimeout(75000);
  p.on("dialog", (d) => d.accept());
  await p.goto("/workspace");
  const phrase = "तीन पेज बनाओ";
  await p.getByLabel("Review language").selectOption("Hindi");
  await p.locator("#request").fill(phrase + "। PRIVATE_SOURCE");
  await p.getByText("Review manually").click();
  await expect(p.getByText("Export", { exact: true })).toBeDisabled();
  await p.getByText("Add detail", { exact: true }).click();
  await p.getByLabel("Field").fill("Website & scope");
  await p.getByLabel("Find exact").fill(phrase);
  await p.getByRole("checkbox").check();
  await p.getByText("Save detail").click();
  await expect(p.locator(".readiness")).toContainText("20/100");
  await p.getByText("Brief & checklist").click();
  await p.getByRole("checkbox").check();
  await p.getByText("Save on this device").click();
  await p.reload();
  await p.getByText("Resume").click();
  await p.getByText("Export", { exact: true }).click();
  await expect(p.getByLabel("Export preview")).toHaveValue(/\[x\] तीन पेज बनाओ/);
  for (const format of ["PDF", "Word"]) {
    const [file] = await Promise.all([
      p.waitForEvent("download"),
      p.getByText("Download " + format).click(),
    ]);
    const path = await file.path(),
      bytes = readFileSync(path);
    if (format === "PDF") {
      expect(bytes.subarray(0, 5).toString()).toBe("%PDF-");
      const result = spawnSync("pdftotext", ["-enc", "UTF-8", path, "-"], {
        encoding: "utf8",
      });
      if (!result.error) {
        expect(result.stdout).toContain("Website");
        expect(result.stdout).toMatch(/[अ-ह]/);
        expect(result.stdout).not.toContain("PRIVATE_SOURCE");
      }
    } else {
      const xml = strFromU8(unzipSync(bytes)["word/document.xml"]);
      expect(xml).toContain("Website &amp; scope");
      expect(xml).toContain("[x] " + phrase);
      expect(xml).not.toContain("PRIVATE_SOURCE");
    }
  }
});
test("mobile risk drilldown and individual scope decisions", async ({
  page: p,
}) => {
  await p.setViewportSize({ width: 360, height: 820 });
  await p.goto("/workspace");
  await p.getByText("Load example").click();
  await p.getByText("Analyse request").click();
  // Hold the first frame so fast and slow runners audit the same contrast.
  const pause = await p.addStyleTag({
    content: ".enter { animation-play-state: paused !important; }",
  });
  await p.locator(".readiness").click();
  await expect(p.locator(".scoreRow")).toHaveCount(6);
  expect(
    await p.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(360);
  expect(
    (await new AxeBuilder({ page: p }).analyze()).violations.map((v) => v.id),
  ).toEqual([]);
  await pause.evaluate((style) => {
    style.parentNode?.removeChild(style);
  });
  await p.getByText("View evidence 1").first().click();
  await expect(p.locator("dialog mark")).toBeVisible();
  await p.keyboard.press("Escape");
  await p.reload();
  await p.locator("#request").fill("Build three pages.");
  await p.getByText("Analyse request").click();
  await p.getByText("Add client reply").click();
  await p
    .locator("dialog textarea")
    .fill("Make that five pages. I will send the photos.");
  await p.getByText("Compare reply").click();
  await expect(p.locator(".scopeChange").first()).toContainText("High impact");
  await p.getByText("Clarify", { exact: true }).first().click();
  await expect(p.getByText(/This will stay open/)).toBeVisible();
  await p.getByText("Keep out of scope", { exact: true }).first().click();
  await p.getByText("Accept", { exact: true }).last().click();
  await p.getByText("Apply choices").click();
  await p.getByText("Export", { exact: true }).click();
  await expect(p.getByLabel("Export preview")).not.toHaveValue(/five pages/);
  await expect(p.getByLabel("Export preview")).toHaveValue(/send the photos/);
});

test("long saved brief paginates and excludes notes and risk suggestions", async ({
  page: p,
}) => {
  await p.goto("/workspace");
  await p.evaluate(() => {
    const values = Array.from(
      { length: 22 },
      (_, i) => "Section " + i + " " + "detail ".repeat(46) + "end",
    );
    const text = values.join(". ");
    const findings = values.map((value, i) => {
      const start = text.indexOf(value);
      return {
        id: String(i),
        active: true,
        accepted: true,
        actionable: true,
        category: "deliverable",
        key: "section." + i,
        label: "Section " + i,
        value,
        status: "Confirmed",
        intent: "required",
        reason: "Requested",
        question: null,
        flags: [],
        risk: {
          severity: "Low",
          consequence: "PRIVATE_ADVICE",
          mitigation: "Check",
        },
        evidence: { sourceId: "r", quote: value, occurrence: 0 },
        spans: [
          { sourceId: "r", quote: value, start, end: start + value.length },
        ],
      };
    });
    localStorage.setItem(
      "briefready.v1",
      JSON.stringify({
        schemaVersion: 1,
        revision: 1,
        sources: [{ id: "r", kind: "request", text }],
        findings,
        notes: [{ id: "note", text: "PRIVATE_NOTE", origin: "Added by user" }],
        checked: [],
      }),
    );
  });
  await p.reload();
  await p.getByText("Resume").click();
  await p.getByText("Export", { exact: true }).click();
  await expect(p.getByLabel("Export preview")).not.toHaveValue(/PRIVATE/);
  const [file] = await Promise.all([
    p.waitForEvent("download"),
    p.getByText("Download PDF").click(),
  ]);
  const path = await file.path();
  const pdf = readFileSync(path).toString("latin1");
  expect(pdf.match(/\/Type\s*\/Page\b/g)!.length).toBeGreaterThan(1);
  const result = spawnSync("pdftotext", ["-enc", "UTF-8", path, "-"], {
    encoding: "utf8",
  });
  if (!result.error) {
    expect(result.stdout).toContain("Section 21");
    expect(result.stdout).not.toContain("PRIVATE");
  }
});

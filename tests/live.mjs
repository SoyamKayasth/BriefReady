// Opt-in only. Uses a running live backend and may incur provider charges.
import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { unzipSync, strFromU8 } from "fflate";
console.log("Started", new Date().toISOString());
const url = "http://127.0.0.1:5173";
const health = await (await fetch(url + "/api/health")).json();
console.log("Health", health);
assert.deepEqual(health, { mode: "live", available: true });
const browser = await chromium.launch({ channel: "chrome" });
let stage = "startup";
try {
  const context = await browser.newContext({
    permissions: ["clipboard-read", "clipboard-write"],
  });
  const p = await context.newPage();
  p.setDefaultTimeout(15000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.name));
  const textOf = async (selector) =>
    (await p.locator(selector).innerText()).trim();
  const clipboard = async () =>
    (await p.evaluate(() => navigator.clipboard.readText())).replaceAll(
      "\r",
      "",
    );
  p.on("dialog", (dialog) => dialog.accept());
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  const request =
    "Build three pages for a bakery website. No login. Launch soon.";
  const reply = "Make that five pages. I will send the photos.";
  async function submit(action, path, text) {
    stage = action;
    const start = Date.now();
    const [response] = await Promise.all([
      p.waitForResponse((r) => r.url() === url + path, { timeout: 35000 }),
      click(action),
    ]);
    const json = await response.json();
    console.log(
      action,
      response.status(),
      Date.now() - start,
      "ms",
      json.code || "",
    );
    if (!response.ok()) {
      const field =
        path === "/api/analyze"
          ? p.locator("#request")
          : p.locator("dialog textarea");
      assert.equal(await field.inputValue(), text);
      console.log("Original input preserved");
      throw Error(json.code);
    }
    const items = json.findings || json.proposals.map((x) => x.after);
    for (const item of items) {
      for (const a of item.spans)
        assert.equal(text.slice(a.start, a.end), a.quote);
      if (item.status === "Confirmed") assert(item.spans.length);
    }
    console.log(
      "Verified",
      items.length,
      "decisions",
      items.reduce((n, x) => n + x.spans.length, 0),
      "spans",
    );
    console.log(
      "Decision checks",
      items.map((x) => [
        x.key,
        x.category,
        x.status,
        x.intent,
        x.flags,
        x.value,
      ]),
    );
    return json;
  }
  await p.goto(url);
  await click("Dark mode");
  await p.getByRole("link", { name: "Analyse a Requirement" }).click();
  await p.locator("#request").waitFor();
  assert.equal(await p.locator("html").getAttribute("data-theme"), "Dark");
  await p.locator("#request").fill(request);
  const { findings } = await submit("Analyse request", "/api/analyze", request);
  stage = "evidence and exclusion";
  assert(
    findings.some((x) => x.category === "deadline" && x.status === "Unclear"),
  );
  assert(
    findings.some((x) => x.intent === "excluded" && /login/i.test(x.value)),
  );
  await p.locator(".overview").waitFor();
  const counts = (await p.locator(".totals b").allTextContents()).map(Number);
  assert.equal(counts[0], findings.length);
  assert.equal(
    counts.slice(1).reduce((a, b) => a + b, 0),
    counts[0],
  );
  await click("Filter Excluded requirements");
  assert.match(await textOf(".stack"), /login/i);
  await click("Show all");
  await click("Readiness & risks");
  assert.equal(await p.locator(".scoreRow").count(), 6);
  const advice = await p
    .locator(".insights article")
    .filter({ hasText: "Gemini suggestion" })
    .count();
  console.log(
    "Totals",
    counts,
    "Readiness",
    await textOf(".readiness strong"),
    "Gemini suggestions",
    advice,
  );
  assert(advice > 0);
  await click("Findings");
  await click("Hide source");
  const proof = findings.find((x) => x.spans.length);
  await click("Evidence");
  assert.equal(
    await p.locator("aside mark").textContent(),
    proof.spans[0].quote,
  );
  await p.setViewportSize({ width: 360, height: 820 });
  await click("Evidence");
  assert.equal(
    await p.locator("dialog mark").textContent(),
    proof.spans[0].quote,
  );
  await p.keyboard.press("Escape");
  await p.setViewportSize({ width: 1360, height: 900 });
  stage = "questions and editing";
  await click("Questions");
  const qs = p.locator("article textarea");
  await qs.first().waitFor();
  assert((await qs.count()) <= 5);
  const date = findings.find(
    (f) => f.category === "deadline" && f.status === "Unclear",
  );
  const dateCard = p.locator("article").filter({ hasText: date.label }).first();
  console.log("Priority questions", await qs.count());
  await dateCard
    .locator("textarea")
    .fill("Which launch date should we plan for?");
  await dateCard.locator("textarea").blur();
  await click("Copy questions");
  assert(
    (await p.evaluate(() => navigator.clipboard.readText())).includes(
      "Which launch date",
    ),
  );
  stage = "comparison";
  await dateCard.getByRole("button", { name: "Add answer" }).click();
  assert.match(await textOf("dialog .notice"), /Which launch date/);
  await p.locator("dialog textarea").fill(reply);
  const { proposals } = await submit(
    "Compare reply",
    "/api/replies/analyze",
    reply,
  );
  stage = "selective acceptance";
  const rows = p.locator("dialog article");
  let count = false,
    photos = false;
  for (const [i, item] of proposals.entries()) {
    const quote = item.evidence.map((x) => x.quote).join(" ");
    const photo = /photos/i.test(quote) && !/five/i.test(quote);
    if (photo) {
      assert.equal(item.after.category, "responsibility");
      assert.equal(item.after.status, "Confirmed");
      assert.equal(item.after.accepted, false);
      photos = true;
    }
    if (/five/i.test(quote)) {
      assert(!item.after.flags.includes("Check who owns this work."));
      assert(/three|3/i.test(item.before?.value ?? ""));
      count = true;
    }
    await rows
      .nth(i)
      .getByRole("button", { name: photo ? "Accept" : "Reject", exact: true })
      .click();
  }
  assert(photos && count);
  assert.equal(await p.locator("dialog .comparison").count(), proposals.length);
  const selection = await textOf("dialog .notice[aria-live]");
  console.log("Selection", selection);
  assert.match(selection, /^1 accepted .*0 undecided$/);
  await click("Apply choices");
  await click("Undo");
  assert.equal(await p.locator(".sources button").count(), 1);
  await click("Redo");
  await click("Reply 1");
  assert.equal(await p.locator(".source").textContent(), reply);
  await click("Original request");
  await click("Brief & checklist");
  stage = "checklist";
  const entry = p
    .locator(".entry")
    .filter({ hasText: /(?:three|3)[ -]pages?/i })
    .first();
  await entry.getByRole("button", { name: "Edit inline" }).click();
  await p
    .locator(".inlineEdit")
    .getByLabel("Field", { exact: true })
    .fill("Bakery scope");
  await p.locator(".inlineEdit input[type=checkbox]").check();
  await click("Save detail");
  await p
    .locator(".entry")
    .filter({ hasText: "Bakery scope" })
    .first()
    .waitFor();
  const check = p.getByRole("checkbox");
  await check.first().check();
  await click("Copy checklist");
  const list = await clipboard();
  console.log("Checklist", list);
  assert(/three|3/i.test(list) && !/photos|login|five|\b5\b/i.test(list));
  await click("Copy brief");
  const brief = await clipboard();
  assert(brief.includes("Bakery scope"));
  assert(/photos/i.test(brief) && !/(five|5) pages/i.test(brief));
  stage = "private notes";
  await click("Add detail");
  await p
    .getByRole("combobox", { name: "Status", exact: true })
    .selectOption("Personal note");
  await p
    .getByRole("textbox", { name: "Personal note", exact: true })
    .fill("PRIVATE_TEST_NOTE");
  await click("Save detail");
  assert.match(await textOf("aside"), /PRIVATE_TEST_NOTE/);
  stage = "save resume clear";
  await click("Save on this device");
  await p.reload();
  await click("Resume");
  await click("Brief & checklist");
  assert(await p.getByRole("checkbox").first().isChecked());
  await click("Copy all");
  const all = await clipboard();
  assert(all.includes(brief) && all.includes(list));
  assert(!all.includes("PRIVATE_TEST_NOTE"));
  assert.match(await textOf("aside"), /PRIVATE_TEST_NOTE/);
  console.log("Restored checked work and private note");
  stage = "exports";
  await click("Preview");
  assert.equal(await p.locator("dialog textarea").inputValue(), all);
  await p.keyboard.press("Escape");
  await click("Export");
  assert.equal(await p.getByLabel("Export preview").inputValue(), all);
  for (const format of ["PDF", "Word"]) {
    const [download] = await Promise.all([
      p.waitForEvent("download"),
      click("Download " + format),
    ]);
    const path = await download.path(),
      bytes = readFileSync(path);
    let content;
    if (format === "PDF") {
      assert.equal(bytes.subarray(0, 5).toString(), "%PDF-");
      const result = spawnSync("pdftotext", ["-enc", "UTF-8", path, "-"], {
        encoding: "utf8",
      });
      if (result.error?.code === "ENOENT") {
        console.log("PDF signature only, pdftotext unavailable");
        continue;
      }
      assert.equal(result.status, 0);
      content = result.stdout;
    } else content = strFromU8(unzipSync(bytes)["word/document.xml"]);
    assert.match(content, /Bakery scope/);
    assert.match(content, /photos/i);
    assert.match(content, /\[x\]/i);
    assert.doesNotMatch(
      content,
      /PRIVATE_TEST_NOTE|five pages|Gemini suggestion/i,
    );
    console.log("Verified download", format, bytes.length, "bytes");
  }
  await p.keyboard.press("Escape");
  await click("Clear");
  await p.locator("#request").waitFor();
  assert.deepEqual(errors, []);
  assert.equal(
    await p.evaluate(() => localStorage.getItem("briefready.v1")),
    null,
  );
  console.log(
    "PASS: live review, exact evidence, questions, reply, checklist, copy, save, resume, clear",
  );
} catch (e) {
  console.error(
    "Failed stage:",
    stage,
    e.name,
    e.stack?.split("\n").find((l) => l.includes("live.mjs")),
  );
  process.exitCode = 1;
} finally {
  await browser.close();
}

// Opt-in only. Uses a running live backend and may incur provider charges.
import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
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
  p.setDefaultTimeout(6000);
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
    if (!response.ok()) throw Error(json.code);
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
      items.map((x) => [x.category, x.status, x.intent, x.flags]),
    );
    return json;
  }
  await p.goto(url + "/workspace");
  await p.locator("#request").fill(request);
  const { findings } = await submit("Analyse request", "/api/analyze", request);
  stage = "evidence and exclusion";
  assert(
    findings.some((x) => x.category === "deadline" && x.status === "Unclear"),
  );
  assert(
    findings.some((x) => x.intent === "excluded" && /login/i.test(x.value)),
  );
  const proof = findings.find((x) => x.spans.length);
  await click("Evidence");
  assert.equal(
    await p.locator("aside mark").textContent(),
    proof.spans[0].quote,
  );
  stage = "questions and editing";
  await click("Questions");
  const qs = p.locator("article textarea");
  await qs.first().waitFor();
  assert((await qs.count()) <= 5);
  await qs.first().fill("Which launch date should we plan for?");
  await qs.first().blur();
  await click("Copy questions");
  assert(
    (await p.evaluate(() => navigator.clipboard.readText())).includes(
      "Which launch date",
    ),
  );
  stage = "comparison";
  await click("Add client reply");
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
  await click("Apply choices");
  await click("Brief & checklist");
  stage = "checklist";
  const check = p.getByRole("checkbox");
  await check.first().check();
  await click("Copy checklist");
  const list = await p.evaluate(() => navigator.clipboard.readText());
  assert(/three|3/i.test(list) && !/photos|login|five|\b5\b/i.test(list));
  await click("Copy brief");
  const brief = await p.evaluate(() => navigator.clipboard.readText());
  assert(/photos/i.test(brief) && !/(five|5) pages/i.test(brief));
  stage = "save resume clear";
  await click("Save on this device");
  await p.reload();
  await click("Resume");
  await click("Brief & checklist");
  assert(await p.getByRole("checkbox").first().isChecked());
  await click("Copy all");
  const all = await p.evaluate(() => navigator.clipboard.readText());
  assert(all.includes(brief) && all.includes(list));
  await click("Clear");
  assert.equal(
    await p.evaluate(() => localStorage.getItem("briefready.v1")),
    null,
  );
  console.log(
    "PASS: live review, exact evidence, questions, reply, checklist, copy, save, resume, clear",
  );
} catch (e) {
  console.error("Failed stage:", stage, e.name);
  process.exitCode = 1;
} finally {
  await browser.close();
}

import { fork } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import { once } from "node:events";
for (const path of readdirSync("client/dist/assets")) {
  const text = readFileSync("client/dist/assets/" + path, "utf8");
  assert(
    !/GEMINI_API_KEY|AIza[A-Za-z0-9_-]{35}|@google\/genai|BRIEFREADY_SECRET_SENTINEL|analysis_policy/.test(
      text,
    ),
  );
}
const server = fork("server/src/start.ts", ["--production"], {
  execArgv: ["--import", "tsx"],
  env: { ...process.env, PORT: "5342", AI_MODE: "fixture", GEMINI_API_KEY: "" },
  silent: true,
});
const logs: string[] = [];
server.stdout!.on("data", (x) => logs.push(x.toString()));
server.stderr!.on("data", (x) => logs.push(x.toString()));
try {
  await once(server.stdout!, "data", { signal: AbortSignal.timeout(20000) });
  const url = "http://127.0.0.1:5342";
  assert.deepEqual(await (await fetch(url + "/api/health")).json(), {
    mode: "manual",
    available: false,
  });
  const probe = "private-smoke-message";
  const response = await fetch(url + "/api/analyze", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ revision: 0, request: { text: probe, id: "r" } }),
  });
  assert.equal(response.status, 503);
  assert(!JSON.stringify(await response.json()).includes(probe));
  assert.equal((await fetch(url + "/api/unknown")).status, 404);
  const browser = await chromium.launch({
    channel: process.env.CI ? "chromium" : "chrome",
  });
  try {
    const page = await browser.newPage();
    await page.goto(url);
    await page.locator("#request").fill("Show <b>Welcome</b> on the homepage.");
    await page.getByText("Review manually").click();
    await page.locator(".source").waitFor();
    assert.equal(await page.locator(".source b").count(), 0);
    assert(!logs.join("").includes(probe));
    console.log(
      "Production health, fixture guard, safe errors/logs, HTML escaping, browser and bundle checks passed.",
    );
  } finally {
    await browser.close();
  }
} finally {
  server.kill();
}

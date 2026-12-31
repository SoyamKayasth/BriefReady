import { it, expect, vi } from "vitest";
import http from "supertest";
import { app } from "../../server/src/app.ts";
import { cases, synthetic } from "../cases.ts";
const body = { request: { id: "r", text: cases[0].text }, revision: 0 };
const valid = { findings: synthetic(cases[0].initial, "r") };
const post = (api: ReturnType<typeof app>, input: object = body) =>
  http(api).post("/api/analyze").send(input);
it("retries only invalid output and sends no-store", async () => {
  const mock = vi
    .fn()
    .mockResolvedValueOnce({ findings: synthetic(cases[15].initial, "r") })
    .mockResolvedValue(valid);
  const r = await post(app({}, mock)).expect(200);
  expect(r.headers["cache-control"]).toBe("no-store");
  expect(mock).toHaveBeenCalledTimes(2);
  expect(r.body.findings[0].spans[0].start).toBe(0);
});
it("rejects unknown source twice", async () => {
  const mock = vi
    .fn()
    .mockResolvedValue({ findings: synthetic(cases[0].initial, "other") });
  await post(app({}, mock)).expect(422);
  expect(mock).toHaveBeenCalledTimes(2);
});
it("handles timeout and quota without retry", async () => {
  const slow = vi.fn(() => new Promise(() => {}));
  await post(app({ AI_TIMEOUT_MS: "10" }, slow)).expect(504);
  expect(slow).toHaveBeenCalledTimes(1);
  const busy = vi.fn().mockRejectedValue({ status: 429 });
  await post(app({}, busy)).expect(429);
  expect(busy).toHaveBeenCalledTimes(1);
  const exhausted = vi
    .fn()
    .mockRejectedValue({ status: 429, code: "insufficient_quota" });
  const response = await post(app({}, exhausted)).expect(429);
  expect(response.body).toMatchObject({
    code: "INSUFFICIENT_QUOTA",
    retryable: false,
  });
  expect(exhausted).toHaveBeenCalledTimes(1);
});
it("enforces body, mode and rate limits", async () => {
  const api = app({ AI_MODE: "live", RATE_LIMIT_PER_MINUTE: "1" });
  await post(api).expect(503);
  await post(api).expect("Retry-After", /\d+/).expect(429);
  await post(app({ NODE_ENV: "production", AI_MODE: "fixture" })).expect(503);
  await post(app({}), {
    request: { id: "r", text: "x".repeat(10001) },
    revision: 1,
  }).expect(413);
  await http(app()).post("/api/analyze").type("json").send("{").expect(400);
});

it("executes the SDK request and parser with a synthetic transport", async () => {
  const transport = vi.fn(
    async () =>
      new Response(
        JSON.stringify({
          id: "res_test",
          object: "response",
          status: "completed",
          output: [
            {
              type: "message",
              role: "assistant",
              content: [
                {
                  type: "output_text",
                  text: JSON.stringify(valid),
                  annotations: [],
                },
              ],
            },
          ],
        }),
        { headers: { "Content-Type": "application/json" } },
      ),
  );
  vi.stubGlobal("fetch", transport);
  try {
    const api = app({ AI_MODE: "live", OPENAI_API_KEY: "synthetic-test-only" });
    await post(api).expect(200);
    expect(transport).toHaveBeenCalledTimes(1);
    const args = transport.mock.calls[0] as unknown as [string, RequestInit];
    const payload = JSON.parse(String(args[1].body));
    expect(payload.store).toBe(false);
    expect(payload.text.format.strict).toBe(true);
    expect(JSON.stringify(payload.text.format.schema)).not.toContain('"allOf"');
    expect(payload.tools).toBeUndefined();
  } finally {
    vi.unstubAllGlobals();
  }
});
it("rejects cross-origin access and oversized bytes safely", async () => {
  const api = app({});
  await http(api)
    .post("/api/analyze")
    .set("Origin", "https://untrusted.invalid")
    .send(body)
    .expect(400);
  await post(api, { text: "x".repeat(262145) }).expect(413);
  const response = await post(
    app({}, async () => {
      throw Error("private error");
    }),
  ).expect(502);
  expect(response.text).not.toContain("private error");
});

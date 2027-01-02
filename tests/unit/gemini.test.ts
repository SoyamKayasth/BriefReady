import { afterEach, expect, it, vi } from "vitest";
import http from "supertest";
import { questions, fresh, apply, tasks, active } from "shared";
import { app } from "../../server/src/app.ts";
import policy from "../../server/src/prompts/analysis-policy.json";
import advanced from "../../server/src/prompts/advanced-analysis-policy.json";
import { cases, synthetic } from "../cases.ts";

const live = { AI_MODE: "live", GEMINI_API_KEY: "synthetic-key" };
const body = { request: { id: "r", text: cases[0].text }, revision: 0 };
const post = () => http(app(live)).post("/api/analyze").send(body);
const envelope = (text: string, finishReason = "STOP") =>
  Response.json({
    candidates: [
      { finishReason, content: { role: "model", parts: [{ text }] } },
    ],
  });
const valid = () =>
  envelope(JSON.stringify({ findings: synthetic(cases[0].initial, "r") }));
function intercept() {
  const transport = vi.fn<typeof fetch>();
  vi.stubGlobal("fetch", transport);
  return transport;
}
afterEach(() => vi.unstubAllGlobals());
it("uses the official Gemini SDK with structured output and verified ranked questions", async () => {
  const transport = intercept().mockResolvedValueOnce(valid());
  const result = await post().expect(200);
  expect(transport).toHaveBeenCalledTimes(1);
  const [url, options] = transport.mock.calls[0];
  expect(String(url)).toContain("gemini-3.8-flash:generateContent");
  const payload = JSON.parse(String(options?.body));
  const prefix = [...policy.systemPrompt, ...advanced.geminiInstructions].join("\n");
  expect(payload.systemInstruction.parts[0].text.startsWith(prefix + "\n")).toBe(true);
  expect(payload.generationConfig.responseMimeType).toBe("application/json");
  const schema = payload.generationConfig.responseJsonSchema;
  expect(schema.properties.findings.type).toBe("array");
  expect(JSON.stringify(schema)).not.toMatch(/"(maxItems|minimum|maximum)":/);
  expect(payload.tools).toBeUndefined();
  expect(JSON.stringify(payload)).not.toContain(live.GEMINI_API_KEY);
  expect(
    questions({
      ...fresh(body.request.text),
      findings: result.body.findings,
    }).map((x) => x.key),
  ).toEqual(cases[0].priority);
});
it("uses the selected model and sends only minimal decision context on replies", async () => {
  const transport = intercept()
    .mockResolvedValueOnce(valid())
    .mockResolvedValueOnce(
      envelope(JSON.stringify({ findings: synthetic(cases[2].updates, "s") })),
    );
  const api = app({ ...live, GEMINI_MODEL: "gemini-test-flash" });
  const d = fresh(body.request.text);
  d.sources[0].id = "r";
  d.findings = (
    await http(api).post("/api/analyze").send(body).expect(200)
  ).body.findings;
  const reply = { id: "s", text: cases[2].reply! };
  const result = await http(api)
    .post("/api/replies/analyze")
    .send({
      revision: 0,
      sources: d.sources,
      currentDecisions: active(d),
      reply,
    })
    .expect(200);
  const [url, options] = transport.mock.calls[1];
  expect(String(url)).toContain("gemini-test-flash:generateContent");
  const data = JSON.parse(
    JSON.parse(String(options?.body)).contents[0].parts[0].text,
  );
  expect(Object.keys(data.current[0]).sort()).toEqual([
    "category",
    "intent",
    "key",
    "status",
    "value",
  ]);
  expect(data.source.text).toBe(reply.text);
  const proposal = result.body.proposals[0];
  expect(proposal.after.accepted).toBe(false);
  const next = apply(d, { ...reply, kind: "reply" }, [
    { ...proposal, disposition: "Accept" },
  ]);
  expect(tasks(next).length).toBeGreaterThan(tasks(d).length);
  expect(questions(next).some((f) => f.key === "site.pages")).toBe(false);
});
it.each([
  "{",
  JSON.stringify({ findings: [], extra: true }),
  JSON.stringify({ findings: synthetic(cases[15].initial, "r") }),
])("corrects malformed or unsupported output once", async (invalid) => {
  const transport = intercept()
    .mockResolvedValueOnce(envelope(invalid))
    .mockResolvedValueOnce(valid());
  await post().expect(200);
  expect(transport).toHaveBeenCalledTimes(2);
  expect(String(transport.mock.calls[1][1]?.body)).toContain(
    "Correct validation failure",
  );
});
it("keeps size and occurrence bounds in Zod when omitted from the Gemini grammar", async () => {
  const [item] = synthetic(cases[0].initial, "r");
  const transport = intercept()
    .mockResolvedValueOnce(
      envelope(JSON.stringify({ findings: Array(81).fill(item) })),
    )
    .mockResolvedValueOnce(
      envelope(
        JSON.stringify({
          findings: [
            { ...item, evidence: { ...item.evidence, occurrence: -1 } },
          ],
        }),
      ),
    );
  await post().expect(422);
  expect(transport).toHaveBeenCalledTimes(2);
});
it("rejects truncated output twice without partial findings", async () => {
  const transport = intercept().mockImplementation(async () =>
    envelope("{}", "MAX_TOKENS"),
  );
  const result = await post().expect(422);
  expect(transport).toHaveBeenCalledTimes(2);
  expect(result.body.findings).toBeUndefined();
});
it.each([
  [429, 429],
  [503, 503],
  [403, 503],
  [504, 504],
])("maps HTTP %i without SDK retries", async (status, expected) => {
  const transport = intercept().mockImplementation(async () =>
    Response.json(
      { error: { code: status, message: "private upstream" } },
      { status },
    ),
  );
  const r = await post().expect(expected);
  expect(transport).toHaveBeenCalledTimes(1);
  expect(r.text).not.toContain("private upstream");
  if (status === 503)
    expect(r.body).toMatchObject({
      code: "MODEL_UNAVAILABLE",
      retryable: true,
    });
  if (status === 429) expect(r.headers["retry-after"]).toBeDefined();
});
it("offers manual review without a key or after safety blocking", async () => {
  const transport = intercept().mockResolvedValueOnce(
    Response.json({ promptFeedback: { blockReason: "SAFETY" } }),
  );
  await http(app({ AI_MODE: "live", GEMINI_API_KEY: " " }))
    .get("/api/health")
    .expect(200, { mode: "live", available: false });
  const r = await post().expect(422);
  expect(r.body.code).toBe("BLOCKED");
  expect(transport).toHaveBeenCalledTimes(1);
});

it("sends the chosen language and requests one correction for invalid risk advice", async () => {
  const findings = synthetic(cases[0].initial, "r");
  const risk = {
    severity: "High",
    consequence: "Review timing",
    mitigation: "Set a date",
  };
  const result = (severity: string) =>
    envelope(
      JSON.stringify({
        findings: findings.map((f) => ({ ...f, risk: { ...risk, severity } })),
      }),
    );
  const transport = intercept()
    .mockResolvedValueOnce(result("Bad"))
    .mockResolvedValueOnce(result("High"));
  const response = await http(app(live))
    .post("/api/analyze")
    .send({ ...body, language: "Marathi" })
    .expect(200);
  expect(transport).toHaveBeenCalledTimes(2);
  expect(
    JSON.parse(String(transport.mock.calls[0][1]?.body)).systemInstruction
      .parts[0].text,
  ).toContain("in Marathi");
  expect(response.body.findings[0].risk).toEqual(risk);
  await http(app(live))
    .post("/api/analyze")
    .send({ ...body, language: "untrusted" })
    .expect(400);
  expect(transport).toHaveBeenCalledTimes(2);
});

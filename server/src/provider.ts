import OpenAI from "openai";
import { z } from "zod";
import { output, verify, reconcile, type Source, type Finding } from "shared";
import spec from "../../BriefReady_Codex_Master_Prompt.json" with { type: "json" };
export type Input = {
  source: Source;
  current?: Pick<Finding, "key" | "category" | "status" | "value" | "intent">[];
};
export type Provider = (
  data: Input,
  signal: AbortSignal,
  correction?: string,
) => Promise<unknown>;
export class Failure extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}
const prompt =
  spec.analysis_policy.system_prompt.join("\n") +
  " Use stable keys like site.pages, content.owner and deadline.launch. Reuse previous keys for replacements. Use source words for values. Missing requires intent unknown, null value and null evidence. Unclear and Missing require a question. Confirmed requires required or excluded intent. Separate each claim. Use deliverable and feature for builder tasks only. Do not include personal commentary. Keep the same key on contradictory statements. When a site scope is unclear, separate site.pages and site.features. A new reply must reference the new source, never a prior source.";
export function live(apiKey: string, model: string): Provider {
  const client = new OpenAI({ apiKey, maxRetries: 0, logLevel: "off" });
  const schema = z.toJSONSchema(output, { target: "draft-7" });
  delete schema.$schema;
  return async (data, signal, correction) => {
    const response = await client.responses.create(
      {
        model,
        store: false,
        max_output_tokens: 12000,
        instructions:
          prompt +
          (correction
            ? " Correct previous validation failure: " + correction
            : ""),
        input: JSON.stringify(data),
        text: {
          format: { type: "json_schema", name: "review", strict: true, schema },
        },
      },
      { signal },
    );
    if (response.status !== "completed") return null;
    try {
      return JSON.parse(response.output_text);
    } catch {
      return null;
    }
  };
}
export const fixture: Provider = async ({ source: s }) => {
  const { cases, synthetic } = await import("../../tests/cases.ts");
  const item = cases.find(
    (x) => (s.kind === "request" ? x.text : x.reply) === s.text,
  );
  if (!item)
    throw new Failure(
      422,
      "EXAMPLE",
      "Synthetic demo supports known examples only. Use manual review.",
    );
  return {
    findings: synthetic(
      s.kind === "request" ? item.initial : item.updates,
      s.id,
    ),
  };
};
export async function extract(
  provider: Provider,
  data: Input,
  signal: AbortSignal,
) {
  let correction: string | undefined;
  for (let i = 0; i < 2; i++) {
    signal.throwIfAborted();
    const raw = await provider(data, signal, correction);
    signal.throwIfAborted();
    try {
      const { findings } = output.parse(raw);
      if (data.source.kind === "request" && !findings.length) throw Error();
      return reconcile(findings.map((c) => verify(c, data.source)));
    } catch (e) {
      correction =
        e instanceof Error && ["QUOTE", "CONTRACT"].includes(e.message)
          ? e.message
          : "SCHEMA";
    }
  }
  throw new Failure(
    422,
    "PROOF",
    "Could not verify the response. Retry or review manually.",
  );
}

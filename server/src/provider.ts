import { output, verify, reconcile, type Source, type Finding } from "shared";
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

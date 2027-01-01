import {
  output,
  verify,
  reconcile,
  type Source,
  type Finding,
  type Candidate,
  matches,
} from "shared";
import { reviewCoverage, separateModifiers } from "./coverage.ts";
import { ZodError } from "zod";
export type Input = {
  language?: import("shared").Language;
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
// A single conflicting quote can cover several sentences. Keep the exact
// location of each statement, including when a phrase repeats elsewhere.
function verifiedClaims(c: Candidate, source: Source) {
  const row = verify(separateModifiers(c), source);
  if (c.intent !== "conflicting" || !row.spans.length || !c.evidence)
    return [row];
  const a = row.spans[0];
  const clauses = [...a.quote.matchAll(/\S[^.!?;]*(?:[.!?;](?=\s|$)|$)/g)];
  if (
    clauses.length < 2 ||
    clauses
      .map((m) => m[0])
      .join("")
      .replace(/\s/g, "") !== a.quote.replace(/\s/g, "")
  )
    return [row];
  return clauses.map((m) => {
    const quote = m[0];
    const occurrence = matches(source, quote).findIndex(
      (x) => x.start === a.start + m.index,
    );
    return verify(
      {
        ...c,
        value: null,
        status: "Unclear",
        evidence: { sourceId: source.id, quote, occurrence },
      },
      source,
    );
  });
}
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
      const rows = findings.flatMap((c) => verifiedClaims(c, data.source));
      if (rows.length > 80) throw Error("SCHEMA");
      // Ask for one grounded correction on a failed multilingual extraction.
      // Persistently ambiguous results retain their flags and cannot become work.
      if (
        !i &&
        /[\u0900-\u097f]|\bnahi+n?\b/i.test(data.source.text) &&
        rows.some((f) =>
          f.flags.some(
            (flag) =>
              flag === "Check exclusion or negation in context." ||
              flag === "Value or quantity needs stronger evidence.",
          ),
        )
      ) {
        correction =
          "Check source-language negation and value fidelity. Copy each affected clause exactly, retaining its actor and any exclusion. Keep all other decisions.";
        continue;
      }
      if (data.source.kind === "request") {
        // An all-gap answer cannot account for a direct instruction.
        if (
          /^[^\p{L}\d]*(build|create|develop|design|show)\s+(?:a|an|the)\s/iu.test(
            data.source.text,
          ) &&
          !rows.some(
            (f) =>
              f.status !== "Missing" &&
              f.spans.length &&
              ["deliverable", "feature", "goal", "other"].includes(f.category),
          )
        )
          throw Error("ACTION_EVIDENCE");
        return reconcile(reviewCoverage(rows, data.source));
      }
      return reconcile(rows);
    } catch (e) {
      if (e instanceof ZodError) {
        // Only static field paths and issue codes, never client/model content.
        correction =
          "SCHEMA " +
          e.issues
            .slice(0, 4)
            .map((issue) => issue.path.join(".") + " " + issue.code)
            .join(", ");
        continue;
      }
      correction =
        e instanceof Error &&
        ["QUOTE", "CONTRACT", "ACTION_EVIDENCE"].includes(e.message)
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

import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import { z } from "zod";
import { output } from "shared";
import v2 from "../../BriefReady_v2.0_Master_Prompt.json" with { type: "json" };
import spec from "../../BriefReady_Codex_Master_Prompt.json" with { type: "json" };
import { Failure, type Provider } from "./provider.ts";

// Keep client-side and server-side contracts aligned. Gemini accepts a subset
// of JSON Schema. Zod still enforces the full constraints after generation.
const responseJsonSchema = z.toJSONSchema(output, {
  override({ jsonSchema }) {
    delete jsonSchema.pattern;
    delete jsonSchema.minLength;
    delete jsonSchema.maxLength;
    // Gemini expands these bounds into grammar states and can reject the
    // entire schema before generation. Enforce them in output.parse instead.
    delete jsonSchema.maxItems;
    delete jsonSchema.minimum;
    delete jsonSchema.maximum;
  },
});
delete responseJsonSchema.$schema;

const instructions = [
  ...spec.analysis_policy.system_prompt,
  ...v2.geminiInstructions,
  "For an unambiguous refusal of a feature (including Marathi नको, Hindi नहीं चाहिए or Hinglish nahi chahiye), return Confirmed with intent excluded. Use the complete verbatim negative phrase for both value and evidence.quote, without adding a translated label or explanation. Preserve uncertainty and conditions as Unclear.",
  "Return no more than 80 findings. Use null for occurrence unless the same quote repeats, then use its zero-based occurrence index.",
  "Use stable lowercase keys like site.pages, content.owner and deadline.launch. Keep one key for conflicting versions of the same decision. Reuse current keys for replacements.",
  "For a Confirmed decision copy the exact source phrase for value, preserving the original number spelling, pronouns, owner and action. Do not paraphrase quantities or add context from a previous message. Missing requires unknown intent, null value and null evidence. Confirmed requires required or excluded intent. Deliverables and features are builder work only.",
  "The speaker is the client. Any promise by the speaker to supply or send materials is category responsibility, never a deliverable or feature. Preserve the first-person wording in both value and evidence. Use separate keys for work and ownership.",
  "For each Missing or Unclear decision, write a concise client-facing question and explain the effect on scope, timing or acceptance in reason. Separate site.pages and site.features where relevant. Do not assign priority scores.",
  "For replies, quote only the new source. Return an empty findings array if no decisions changed. Never infer acceptance.",
  "First extract every explicit commitment before considering omissions. A direct request to build, design, create or display something IS a deliverable even with no details. Preserve the action and object together in the quote, including original whitespace and accents. Never replace the main deliverable with Missing entries.",
  "When an otherwise definite task contains a vague modifier, quote the whole task, use only the concrete action and object as its Confirmed value, and emit the modifier separately as Unclear style or deadline. A vague deadline is not a second Missing deadline. Keep excluded and deferred phases on distinct keys.",
  "For contradictory dates of the same milestone, return a separate Unclear finding for EACH date under the same key, intent conflicting, its own exact quote and a nonempty question asking which date applies. Different milestones get different keys. Never turn a schedule into builder work.",
  "Every finding needs a nonempty reason, a short lowercase ASCII key (letters, digits, dot, hyphen and underscore only), and a nonempty label. For Missing return null evidence and value, intent unknown and a nonempty question. For Unclear return exact evidence and a nonempty question. Use JSON null instead of empty strings. For unique quotes use occurrence null.",
  "Only a website project can have Missing page scope. Never assume a project type from dates or features. For a requested website keep the site itself separate from unanswered page list, feature scope, content ownership, deadline and approval. Use site.pages for page counts and lists. For apps ask about functionality, not pages. Never ask for supplied assets, answered items, or an already fixed page count.",
  "Use separate ownership keys for copy and images. Keep questions short, with impact only in reason. Explanations and questions are not evidence.",
].join("\n");

export function createGeminiProvider(
  apiKey: string,
  model = "gemini-3.8-flash",
): Provider {
  const client = new GoogleGenAI({
    apiKey,
    enterprise: false,
    httpOptions: { retryOptions: { attempts: 1 } },
  });
  return async (data, signal, correction) => {
    const response = await client.models.generateContent({
      model,
      contents: JSON.stringify({ source: data.source, current: data.current }),
      config: {
        abortSignal: signal,
        systemInstruction:
          instructions +
          "\nWrite labels, questions, risk advice and reasons in " +
          (!data.language || data.language === "Auto"
            ? "the language and script of the latest source"
            : data.language === "Hinglish"
              ? "Hinglish (Hindi mixed with English in Latin script)"
              : data.language) +
          ". Keep quoted values and evidence verbatim." +
          (data.source.kind === "request"
            ? "\nReview the initial request. Include relevant Missing decisions for unanswered scope, ownership, schedule and approval gaps that affect the estimate."
            : "\nCompare only this reply to current decisions. Explicit corrections replace the old value using its key. Add independent client commitments separately.") +
          (correction ? "\nCorrect validation failure: " + correction : "") +
          (correction === "QUOTE"
            ? ". Copy each evidence.quote character for character from source.text. Preserve capitalisation and punctuation. Do not concatenate phrases. Use null occurrence for a unique match."
            : "") +
          (correction === "CONTRACT"
            ? ". Check status, intent and nullability. Every non-Missing item needs evidence from source.id. Each Unclear or Missing item requires a question."
            : "") +
          (correction === "ACTION_EVIDENCE"
            ? ". Include an evidence-backed finding for the requested action and object. Use Unclear if uncertain."
            : ""),
        responseMimeType: "application/json",
        responseJsonSchema,
        maxOutputTokens: 12000,
        ...(model.startsWith("gemini-3.")
          ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
          : {}),
      },
    });
    const candidate = response.candidates?.[0];
    if (
      response.promptFeedback?.blockReason ||
      candidate?.finishReason === "SAFETY"
    ) {
      throw new Failure(
        422,
        "BLOCKED",
        "Gemini declined this message. Review manually.",
      );
    }
    if (candidate?.finishReason !== "STOP") return null;
    const parts = candidate.content?.parts?.filter((part) => !part.thought);
    if (!parts?.length || parts.some((part) => typeof part.text !== "string"))
      return null;
    try {
      return JSON.parse(parts.map((part) => part.text).join(""));
    } catch {
      return null;
    }
  };
}

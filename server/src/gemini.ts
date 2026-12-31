import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import { z } from "zod";
import { output } from "shared";
import spec from "../../BriefReady_Codex_Master_Prompt.json" with { type: "json" };
import { Failure, type Provider } from "./provider.ts";

// Keep client-side and server-side contracts aligned. Gemini accepts a subset
// of JSON Schema. Zod still enforces the full constraints after generation.
const responseJsonSchema = z.toJSONSchema(output, {
  override({ jsonSchema }) {
    delete jsonSchema.pattern;
    delete jsonSchema.minLength;
    delete jsonSchema.maxLength;
  },
});
delete responseJsonSchema.$schema;

const instructions = [
  ...spec.analysis_policy.system_prompt,
  "Use stable lowercase keys like site.pages, content.owner and deadline.launch. Keep one key for conflicting versions of the same decision. Reuse current keys for replacements.",
  "Use the source words for values. Missing requires unknown intent, null value and null evidence. Confirmed requires required or excluded intent. Deliverables and features are builder work only.",
  "For each Missing or Unclear decision, write a concise client-facing question and explain the effect on scope, timing or acceptance in reason. Separate site.pages and site.features where relevant. Do not assign priority scores.",
  "For replies, quote only the new source. Return an empty findings array if no decisions changed. Never infer acceptance.",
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
      contents: JSON.stringify(data),
      config: {
        abortSignal: signal,
        systemInstruction:
          instructions +
          (correction ? "\nCorrect validation failure: " + correction : ""),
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

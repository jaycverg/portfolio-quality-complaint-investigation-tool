/**
 * AI abstraction for drafting the customer response letter.
 *
 * Contract (per PORTFOLIO_CONVENTIONS): the feature MUST work with no API key.
 * When neither ANTHROPIC_API_KEY nor OPENAI_API_KEY is set, we return a
 * deterministic, template-based draft. When a key is present, we ask the model
 * to polish that same template into a warmer, more specific letter — but if the
 * call fails for any reason we silently fall back to the deterministic draft, so
 * the UI never breaks.
 */

import type { CapaType } from "@/lib/complaint";

export interface ResponseDraftInput {
  ref: string;
  customer: string;
  product: string;
  description: string;
  severity: string;
  rootCause?: string | null;
  actions: { type: CapaType; description: string }[];
}

export interface ResponseDraft {
  letter: string;
  /** "mock" when generated offline, or the provider name when a key was used. */
  source: "mock" | "anthropic" | "openai";
}

/** Which provider (if any) we can use, honoring AI_PROVIDER as a tie-breaker. */
function selectedProvider(): "anthropic" | "openai" | null {
  const preferred = process.env.AI_PROVIDER;
  const hasAnthropic = !!process.env.ANTHROPIC_API_KEY;
  const hasOpenAI = !!process.env.OPENAI_API_KEY;
  if (preferred === "anthropic" && hasAnthropic) return "anthropic";
  if (preferred === "openai" && hasOpenAI) return "openai";
  if (hasAnthropic) return "anthropic";
  if (hasOpenAI) return "openai";
  return null;
}

/** Deterministic, offline template. Always available, fully demoable. */
export function buildTemplateLetter(input: ResponseDraftInput): string {
  const corrective = input.actions.filter((a) => a.type === "corrective");
  const preventive = input.actions.filter((a) => a.type === "preventive");

  const lines: string[] = [];
  lines.push(`Dear ${input.customer},`);
  lines.push("");
  lines.push(
    `Thank you for bringing the issue with ${input.product} to our attention ` +
      `(reference ${input.ref}). We take every quality concern seriously and have ` +
      `completed a formal investigation into the matter you reported:`
  );
  lines.push("");
  lines.push(`  "${input.description.trim()}"`);
  lines.push("");

  if (input.rootCause) {
    lines.push(
      `Our investigation determined the root cause to be: ${input.rootCause.trim()}`
    );
    lines.push("");
  }

  if (corrective.length > 0) {
    lines.push("To correct the immediate problem, we have taken the following actions:");
    corrective.forEach((a) => lines.push(`  • ${a.description.trim()}`));
    lines.push("");
  }

  if (preventive.length > 0) {
    lines.push("To prevent recurrence, we are implementing these preventive measures:");
    preventive.forEach((a) => lines.push(`  • ${a.description.trim()}`));
    lines.push("");
  }

  lines.push(
    "We sincerely apologize for the inconvenience this has caused and appreciate " +
      "your patience while we resolved it. Please don't hesitate to reach out if " +
      "we can be of any further assistance."
  );
  lines.push("");
  lines.push("Sincerely,");
  lines.push("The Quality Assurance Team");

  return lines.join("\n");
}

/**
 * Drafts a customer response letter. Uses the deterministic template offline;
 * polishes it with a model when a key is configured. Never throws.
 */
export async function draftResponseLetter(
  input: ResponseDraftInput
): Promise<ResponseDraft> {
  const template = buildTemplateLetter(input);
  const provider = selectedProvider();
  if (!provider) return { letter: template, source: "mock" };

  const prompt =
    "You are a quality-assurance manager writing a formal response letter to a " +
    "customer who filed a product complaint. Rewrite the draft below to be warm, " +
    "specific, and professional. Keep all factual details (reference, root cause, " +
    "corrective and preventive actions). Return ONLY the letter text.\n\n" +
    `Draft:\n${template}`;

  try {
    if (provider === "anthropic") {
      const Anthropic = (await import("@anthropic-ai/sdk")).default;
      const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY! });
      const res = await client.messages.create({
        model: "claude-sonnet-4-6",
        max_tokens: 1024,
        messages: [{ role: "user", content: prompt }],
      });
      const text = res.content[0]?.type === "text" ? res.content[0].text.trim() : "";
      return { letter: text || template, source: "anthropic" };
    }

    const OpenAI = (await import("openai")).default;
    const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY! });
    const res = await client.chat.completions.create({
      model: "gpt-4o",
      max_tokens: 1024,
      messages: [{ role: "user", content: prompt }],
    });
    const text = res.choices[0]?.message?.content?.trim() ?? "";
    return { letter: text || template, source: "openai" };
  } catch {
    // Any network / auth / quota failure → deterministic fallback.
    return { letter: template, source: "mock" };
  }
}

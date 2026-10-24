// Break a transcript down into Hook / Body / CTA with an AI model via OpenRouter.
// Docs: https://openrouter.ai/docs/api-reference/chat-completion

import { z } from "zod";
import { AppError } from "./errors";

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
const DEFAULT_MODELS = "nvidia/nemotron-3.5-super-vl:free,dots-studio/dots-3-note-preview:free";

export const SEGMENT_KINDS = ["hook", "rehook", "body", "cta", "other"] as const;
export type SegmentKind = (typeof SEGMENT_KINDS)[number];

const BreakdownSchema = z.object({
  segments: z
    .array(
      z.object({
        kind: z.enum(SEGMENT_KINDS).catch("other"),
        label: z.string(),
        text: z.string(),
        purpose: z.string(),
      })
    )
    .min(1),
  hook_analysis: z.object({ type: z.string(), why_it_works: z.string() }),
  cta_analysis: z.object({ type: z.string(), why_it_works: z.string() }),
  structure: z.string(),
  tone_pacing: z.string(),
  strengths: z.string(),
  template: z.string(),
  transcript_notes: z.string().catch(""),
});

export type Breakdown = z.infer<typeof BreakdownSchema>;

const SYSTEM_PROMPT = `You are a short-form video script analyst. You receive the transcript of an Instagram reel, TikTok or YouTube Short and break it down into its structural parts.

The transcript may be auto-generated: it can contain repeated lines, misheard words and no punctuation. Clean these up when quoting (fix obvious mishearings, drop duplicated fragments, add punctuation) but never invent words or change the meaning. Mention notable fixes in transcript_notes.

Split the ENTIRE script, in order, into segments. Every part of the script belongs to exactly one segment. Segment kinds:
- "hook": the opening line(s) that grab attention, usually the first 1-3 seconds. Exactly one.
- "rehook": a later line that re-grabs attention (pattern interrupt, "but wait", a promise of payoff). Optional.
- "body": the main content, split into logical beats (context, problem, tip, proof, story, example, payoff, open loop...).
- "cta": the call to action (follow, comment a keyword, save, share, link in bio, DM). Omit if there is none.
- "other": anything that fits none of the above (sponsor read, outro, teaser).

Quote in the transcript's language; write all analysis in English.

Respond with ONLY a JSON object, no markdown fences, in exactly this shape:
{
  "segments": [
    { "kind": "hook" | "rehook" | "body" | "cta" | "other", "label": "short name, e.g. Hook, Re-hook, Core analogy, CTA", "text": "the cleaned-up quote", "purpose": "one sentence: what this part does and why it works" }
  ],
  "hook_analysis": { "type": "e.g. question, bold claim, curiosity gap, pain point, pattern interrupt, story opener", "why_it_works": "1-2 sentences" },
  "cta_analysis": { "type": "e.g. comment keyword, follow, save, link in bio, or None", "why_it_works": "1-2 sentences, or what a missing CTA costs" },
  "structure": "the formula with arrows, e.g. Hook → Re-hook → Analogy → Payoff → CTA",
  "tone_pacing": "1-2 sentences",
  "strengths": "1-2 sentences on what makes this script effective",
  "template": "the script rewritten as a reusable fill-in-the-blanks template using [brackets], one line per segment",
  "transcript_notes": "short note on transcript fixes, or an empty string"
}`;

type Message = { role: "system" | "user" | "assistant"; content: string };

async function callOpenRouter(messages: Message[]): Promise<{ content: string; model: string }> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey || apiKey.startsWith("paste-")) {
    throw new AppError("OPENROUTER_API_KEY is missing. Add it to your .env file and restart the app.", 500);
  }
  const models = (process.env.OPENROUTER_MODEL || DEFAULT_MODELS)
    .split(",")
    .map((m) => m.trim())
    .filter(Boolean);

  let res: Response;
  try {
    res = await fetch(OPENROUTER_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "X-Title": "Reel Anatomy",
      },
      body: JSON.stringify({
        ...(models.length > 1 ? { models } : { model: models[0] }),
        messages,
        response_format: { type: "json_object" },
        temperature: 0.3,
      }),
    });
  } catch {
    throw new AppError("Couldn't reach OpenRouter. Check your connection and try again.", 502);
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.error) {
    throw new AppError(openRouterMessage(res.status, data.error?.message), res.status === 429 ? 429 : 502);
  }

  const content = data.choices?.[0]?.message?.content;
  if (!content) throw new AppError("The AI returned an empty response. Try again.", 502);
  return { content, model: data.model || models[0] };
}

function openRouterMessage(status: number, detail?: string) {
  switch (status) {
    case 401:
      return "OpenRouter rejected your API key. Check OPENROUTER_API_KEY in .env.";
    case 402:
      return "OpenRouter says your account needs credits for this model. Try a different :free model.";
    case 429:
      return "The free AI model is rate-limited right now. Wait a minute and try again.";
    default:
      return `OpenRouter error (${status}): ${detail || "unknown error"}`;
  }
}

// Free models sometimes wrap JSON in ```fences``` or add chatter; pull out the object and validate it.
function parseBreakdown(content: string): { ok: true; data: Breakdown } | { ok: false; error: string } {
  const start = content.indexOf("{");
  const end = content.lastIndexOf("}");
  if (start === -1 || end <= start) return { ok: false, error: "no JSON object found" };

  let json: unknown;
  try {
    json = JSON.parse(content.slice(start, end + 1));
  } catch (err) {
    return { ok: false, error: `invalid JSON (${(err as Error).message})` };
  }

  const result = BreakdownSchema.safeParse(json);
  if (result.success) return { ok: true, data: result.data };
  const issues = result.error.issues
    .slice(0, 4)
    .map((i) => `${i.path.join(".") || "root"}: ${i.message}`)
    .join("; ");
  return { ok: false, error: issues };
}

export async function breakdownScript(transcript: string): Promise<{ breakdown: Breakdown; model: string }> {
  const messages: Message[] = [
    { role: "system", content: SYSTEM_PROMPT },
    { role: "user", content: `Transcript:\n\n${transcript}` },
  ];

  // One retry: show the model what was wrong and ask again.
  for (let attempt = 0; attempt < 2; attempt++) {
    const { content, model } = await callOpenRouter(messages);
    const parsed = parseBreakdown(content);
    if (parsed.ok) return { breakdown: parsed.data, model };
    console.warn(`Malformed breakdown from ${model}: ${parsed.error}`);
    messages.push(
      { role: "assistant", content },
      { role: "user", content: `That response was not valid (${parsed.error}). Reply again with ONLY the JSON object, in exactly the shape requested.` }
    );
  }
  throw new AppError("The AI returned a malformed breakdown twice. Try again, or switch OPENROUTER_MODEL in .env.", 502);
}

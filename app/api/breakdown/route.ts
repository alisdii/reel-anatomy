import { getCurrentUser, guardApi } from "@/lib/auth";
import { breakdownScript } from "@/lib/breakdown";
import { AppError, errorResponse } from "@/lib/errors";
import { saveBreakdown } from "@/lib/history";
import { cleanVideoUrl } from "@/lib/supadata";
import { assertCanUse, errorText, getUsage, recordUse } from "@/lib/usage";

export const maxDuration = 120;

// A long (1 hour) video is roughly 60,000 characters; refuse anything far beyond that.
const MAX_TRANSCRIPT_CHARS = 120_000;

export async function POST(req: Request) {
  try {
    const denied = await guardApi();
    if (denied) return denied;
    const user = await getCurrentUser();
    // Checked again here so calling this route directly can't get around the limit.
    if (user) await assertCanUse(user);
    const { transcript, url, lang } = await req.json();
    if (typeof transcript !== "string" || !transcript.trim()) {
      throw new AppError("No transcript to analyze.", 400);
    }
    if (transcript.length > MAX_TRANSCRIPT_CHARS) {
      throw new AppError("That transcript is too long to analyze.", 413);
    }

    const cleanUrl = cleanVideoUrl(String(url ?? ""));
    const language = typeof lang === "string" ? lang.slice(0, 20) : "unknown";
    let result;
    try {
      result = await breakdownScript(transcript);
    } catch (err) {
      if (user) {
        await recordUse({ userId: user.id, url: cleanUrl, status: "error", lang: language, transcript, error: errorText(err) });
      }
      throw err;
    }
    // Only a finished breakdown uses up one of the user's breakdowns.
    if (user) {
      await recordUse({
        userId: user.id,
        url: cleanUrl,
        status: "ok",
        model: result.model,
        lang: language,
        transcript,
        breakdown: result.breakdown,
      });
    }

    // Save to the signed-in user's history. A failed save must never lose the breakdown they just waited for.
    let history: "saved" | "failed" | "off" = "off";
    if (user) {
      try {
        await saveBreakdown({
          url: cleanUrl,
          lang: language,
          transcript,
          breakdown: result.breakdown,
          model: result.model,
        });
        history = "saved";
      } catch (err) {
        console.error("Saving history failed:", err);
        history = "failed";
      }
    }
    const usage = user ? await getUsage(user).catch(() => null) : null;
    return Response.json({ ...result, history, usage });
  } catch (err) {
    return errorResponse(err);
  }
}

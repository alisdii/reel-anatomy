import { getCurrentUser, guardApi } from "@/lib/auth";
import { errorResponse } from "@/lib/errors";
import { cleanVideoUrl, getTranscript } from "@/lib/supadata";
import { assertCanUse, errorText, recordUse } from "@/lib/usage";

// Long videos are transcribed as a background job that we poll.
export const maxDuration = 300;

export async function POST(req: Request) {
  try {
    const denied = await guardApi();
    if (denied) return denied;
    const user = await getCurrentUser();
    // Checked before calling Supadata, so someone who's out of breakdowns can't spend credits.
    if (user) await assertCanUse(user);
    const { url } = await req.json();
    const clean = cleanVideoUrl(String(url ?? ""));
    try {
      return Response.json(await getTranscript(clean));
    } catch (err) {
      if (user) await recordUse({ userId: user.id, url: clean, status: "error", error: errorText(err) });
      throw err;
    }
  } catch (err) {
    return errorResponse(err);
  }
}

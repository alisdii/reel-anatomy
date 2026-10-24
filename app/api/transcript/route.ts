import { guardApi } from "@/lib/auth";
import { errorResponse } from "@/lib/errors";
import { cleanVideoUrl, getTranscript } from "@/lib/supadata";

// Long videos are transcribed as a background job that we poll.
export const maxDuration = 300;

export async function POST(req: Request) {
  try {
    const denied = await guardApi();
    if (denied) return denied;
    const { url } = await req.json();
    const transcript = await getTranscript(cleanVideoUrl(String(url ?? "")));
    return Response.json(transcript);
  } catch (err) {
    return errorResponse(err);
  }
}

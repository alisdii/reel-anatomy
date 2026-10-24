import { getCurrentUser, guardApi } from "@/lib/auth";
import { AppError, errorResponse } from "@/lib/errors";
import { deleteBreakdown, listHistory } from "@/lib/history";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET() {
  try {
    const denied = await guardApi();
    if (denied) return denied;
    // Development without Supabase keys: nobody is signed in, so there is no history to show.
    if (!(await getCurrentUser())) return Response.json({ items: [] });
    return Response.json({ items: await listHistory() }, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE(req: Request) {
  try {
    const denied = await guardApi();
    if (denied) return denied;
    const id = new URL(req.url).searchParams.get("id") ?? "";
    if (!UUID.test(id)) throw new AppError("That entry doesn't exist.", 400);
    if (await getCurrentUser()) await deleteBreakdown(id);
    return Response.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}

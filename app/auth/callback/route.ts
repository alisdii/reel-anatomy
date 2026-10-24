import { NextResponse } from "next/server";
import { safeNext } from "@/lib/auth";
import { isAuthConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

// The link in the confirmation email lands here with a one-time code.
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");

  if (code && isAuthConfigured()) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(safeNext(searchParams.get("next")), origin));
  }
  // Opened on another device or browser: the email is still confirmed, they just need to log in.
  return NextResponse.redirect(new URL("/login?notice=confirmed", origin));
}

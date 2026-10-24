import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isAuthConfigured, supabaseKey, supabaseUrl } from "@/lib/supabase/config";

// Pages anyone can open. Everything else (the tool and the /api routes) needs a signed-in user.
const PUBLIC = ["/about", "/login", "/signup", "/auth"];
const isPublic = (path: string) => PUBLIC.some((p) => path === p || path.startsWith(`${p}/`));

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isApi = pathname.startsWith("/api/");

  if (!isAuthConfigured()) {
    // Fail closed in production; in development the tool keeps working until Supabase is set up.
    if (process.env.NODE_ENV === "production" && !isPublic(pathname)) {
      return new NextResponse("Login isn't configured on the server.", { status: 503 });
    }
    return NextResponse.next();
  }

  let response = NextResponse.next({ request });
  const supabase = createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers ?? {}).forEach(([key, value]) => response.headers.set(key, value));
      },
    },
  });

  // Verifies the session token (and refreshes it when needed). Never use getSession() here.
  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims?.sub);

  if (!signedIn && !isPublic(pathname)) {
    if (isApi) return Response.json({ error: "Please log in to use this." }, { status: 401 });
    const url = request.nextUrl.clone();
    url.search = "";
    if (pathname === "/") {
      // First-time visitors land on the About page; it links to log in / sign up.
      url.pathname = "/about";
    } else {
      url.pathname = "/login";
      url.search = `?next=${encodeURIComponent(pathname + request.nextUrl.search)}`;
    }
    return NextResponse.redirect(url);
  }

  if (signedIn && (pathname === "/login" || pathname === "/signup")) {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};

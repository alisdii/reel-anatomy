import Link from "next/link";
import { signOut } from "@/app/auth/actions";
import { getCurrentUser, isAdmin } from "@/lib/auth";
import Logo from "./Logo";

// Pill nav on Soft Meadow. The yellow button is reserved for the main action on each page
// (one per viewport), so the nav's own actions are dark or plain.
export default async function SiteNav({ current }: { current?: "about" | "app" | "login" | "signup" | "admin" }) {
  const user = await getCurrentUser();
  const link = (active: boolean) =>
    `rounded-full px-2.5 py-3 text-[15px] sm:px-4 sm:text-base font-medium transition-colors duration-200 hover:bg-canvas ${
      active ? "bg-canvas" : ""
    }`;
  const dark =
    "whitespace-nowrap rounded-full bg-deep-ink px-3.5 py-3 text-[15px] font-medium text-white transition-colors duration-200 hover:bg-charcoal sm:px-5 sm:text-base";

  return (
    <header className="mx-auto max-w-[1200px] px-4 pt-4 sm:px-8">
      <nav aria-label="Main" className="flex items-center justify-between gap-2 rounded-full bg-soft-meadow py-1.5 pl-3 pr-1.5 sm:pl-6">
        <Logo />
        <div className="flex items-center gap-1">
          <Link href="/" className={`hidden sm:inline-block ${link(current === "about")}`} aria-current={current === "about" ? "page" : undefined}>
            About
          </Link>
          {user ? (
            <>
              {user.firstName && <span className="hidden px-2 text-[14px] text-slate md:inline">Hi, {user.firstName}</span>}
              {isAdmin(user.role) && (
                <Link href="/admin" className={link(current === "admin")} aria-current={current === "admin" ? "page" : undefined}>
                  Admin
                </Link>
              )}
              <form action={signOut}>
                <button type="submit" className={link(false)}>
                  Log out
                </button>
              </form>
              <Link href="/app" aria-current={current === "app" ? "page" : undefined} className={dark}>
                Open<span className="hidden sm:inline">&nbsp;the</span>&nbsp;app
              </Link>
            </>
          ) : (
            <>
              <Link href="/login" className={link(current === "login")} aria-current={current === "login" ? "page" : undefined}>
                Log in
              </Link>
              <Link href="/signup" className={dark} aria-current={current === "signup" ? "page" : undefined}>
                Sign up
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}

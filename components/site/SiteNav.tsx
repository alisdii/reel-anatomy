import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import Logo from "./Logo";

// Pill nav on Soft Meadow. The yellow button is reserved for the main action on each page
// (one per viewport), so the nav's own actions are dark or plain.
export default async function SiteNav({ current }: { current?: "about" | "app" | "login" | "signup" | "settings" }) {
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
              <Link
                href="/settings"
                aria-label={user.firstName ? `Hi, ${user.firstName} (settings)` : "Settings"}
                aria-current={current === "settings" ? "page" : undefined}
                className={`max-w-[9rem] truncate sm:max-w-[16rem] ${link(current === "settings")}`}
              >
                {user.firstName ? `Hi, ${user.firstName}` : "Settings"}
              </Link>
              <Link href="/app" aria-current={current === "app" ? "page" : undefined} className={dark}>
                Dashboard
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

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowUpRight, History, KeyRound, LayoutDashboard, LogOut, Menu, Search, UserRound, Users, X } from "lucide-react";
import { signOut } from "@/app/auth/actions";
import { LogoMark } from "@/components/site/Logo";
import type { Role } from "@/lib/auth";

type Viewer = { name: string; email: string; role: Role };

// Icons are named, not passed as components, because this is a client component fed from the server.
const ICONS = { overview: LayoutDashboard, users: Users, profile: UserRound, security: KeyRound, history: History, tool: ArrowUpRight };
export type NavItem = { href: string; label: string; icon: keyof typeof ICONS; exact?: boolean };
export type NavSection = { title: string; items: NavItem[] };

// App-style layout shared by Admin and Settings: a full-height sidebar (a drawer on phones) and a sticky top bar.
export default function AppShell({
  viewer,
  homeHref,
  sections,
  searchHref,
  children,
}: {
  viewer: Viewer;
  homeHref: string;
  sections: NavSection[];
  searchHref?: string;
  children: React.ReactNode;
}) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const isActive = (i: NavItem) => (i.exact ? path === i.href : path === i.href || path.startsWith(`${i.href}/`));
  const first = viewer.name.split(" ")[0] || "there";
  const initials = viewer.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");

  return (
    <div className="meadow flex min-h-dvh">
      {open && <div className="fixed inset-0 z-30 bg-deep-ink/40 lg:hidden" onClick={() => setOpen(false)} aria-hidden />}

      <aside
        id="admin-sidebar"
        aria-label="Sidebar"
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-deep-ink/10 bg-soft-meadow transition-transform duration-200 lg:sticky lg:top-0 lg:h-dvh lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-16 items-center justify-between gap-2 border-b border-deep-ink/10 px-4">
          <Link href={homeHref} className="flex items-center gap-2 rounded-full py-1">
            <LogoMark size={28} />
            <span className="font-hedvig text-[19px] leading-none">reel anatomy</span>
          </Link>
          <button type="button" onClick={() => setOpen(false)} className="grid size-11 place-items-center rounded-full hover:bg-canvas lg:hidden" aria-label="Close menu">
            <X className="size-5" aria-hidden />
          </button>
        </div>

        <nav className="flex flex-1 flex-col gap-1 overflow-y-auto p-3">
          {sections.map((section) => (
            <div key={section.title} className="flex flex-col gap-1">
              <p className="px-3 pb-1 pt-3 text-[12px] font-medium uppercase tracking-[-0.02em] text-slate first:pt-2">{section.title}</p>
              {section.items.map((i) => {
                const Icon = ICONS[i.icon];
                const active = isActive(i);
                return (
                  <Link
                    key={i.href}
                    href={i.href}
                    aria-current={active ? "page" : undefined}
                    className={`flex min-h-11 items-center gap-3 rounded-xl px-3 text-[15px] font-medium transition-colors duration-200 ${
                      active ? "bg-deep-ink text-white" : "hover:bg-canvas"
                    }`}
                  >
                    <Icon className="size-[18px]" aria-hidden />
                    {i.label}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="border-t border-deep-ink/10 p-3">
          <div className="flex items-center gap-3 px-1 pb-3">
            <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-deep-ink text-[13px] font-semibold text-white">
              {initials}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[14px] font-medium">{viewer.name}</span>
              <span className="block truncate text-[12px] text-slate">{viewer.email}</span>
            </span>
          </div>
          <form action={signOut}>
            <button
              type="submit"
              className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-deep-ink/15 bg-white text-[15px] font-medium transition-colors duration-200 hover:bg-deep-ink hover:text-white"
            >
              <LogOut className="size-[18px]" aria-hidden />
              Log out
            </button>
          </form>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-deep-ink/10 bg-canvas/90 px-4 backdrop-blur sm:px-6">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="grid size-11 place-items-center rounded-full hover:bg-soft-meadow lg:hidden"
            aria-label="Open menu"
            aria-controls="admin-sidebar"
            aria-expanded={open}
          >
            <Menu className="size-5" aria-hidden />
          </button>
          <p className="truncate text-[17px] font-semibold">Welcome back, {first}</p>
          <div className="ml-auto flex items-center gap-2">
            {searchHref && (
              <>
                <form action={searchHref} method="get" role="search" className="relative hidden sm:block">
                  <label htmlFor="shell-search" className="sr-only">
                    Search users
                  </label>
                  <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate" aria-hidden />
                  <input
                    id="shell-search"
                    name="q"
                    type="search"
                    placeholder="Search users…"
                    className="h-10 w-56 rounded-full border border-deep-ink/15 bg-white pl-9 pr-4 text-[14px] placeholder:text-slate"
                  />
                </form>
                <Link href={searchHref} className="grid size-11 place-items-center rounded-full hover:bg-soft-meadow sm:hidden" aria-label="Search users">
                  <Search className="size-5" aria-hidden />
                </Link>
              </>
            )}
            <span title={viewer.email} aria-hidden className="grid size-9 place-items-center rounded-full bg-deep-ink text-[13px] font-semibold text-white">
              {initials}
            </span>
          </div>
        </header>
        <main id="main" className="flex min-w-0 flex-1 flex-col gap-6 p-4 sm:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}

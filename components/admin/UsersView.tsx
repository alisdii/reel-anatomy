import Link from "next/link";
import { ChevronRight, Download, Search } from "lucide-react";
import type { AdminUserRow } from "@/lib/admin";
import { filterUsers, type Filters } from "@/lib/admin-filters";
import { AccountBadge, Avatar, Card, day, PageHeading, Progress } from "@/components/dashboard/ui";

export default function UsersView({
  users,
  filters,
  basePath,
  exportHref,
}: {
  users: AdminUserRow[];
  filters: Filters;
  basePath: string;
  exportHref: string;
}) {
  const shown = filterUsers(users, filters);
  return (
    <>
      <PageHeading
        title="Users"
        description="Click a person to see their details, what they asked for and what they got."
        action={
          <a
            href={exportHref}
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-deep-ink/20 bg-white px-4 text-[14px] font-medium transition-colors duration-200 hover:bg-soft-meadow"
          >
            <Download className="size-4" aria-hidden />
            Export CSV
          </a>
        }
      />

      <Card aria-label="All users">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-deep-ink/10 p-4 sm:px-6">
          <p className="text-[14px] text-slate">{filters.q ? `${shown.length} of ${users.length} users` : `${users.length} users`}</p>
          <form method="get" role="search" className="relative w-full sm:w-72">
            <label htmlFor="q" className="sr-only">
              Search users
            </label>
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate" aria-hidden />
            <input
              id="q"
              name="q"
              type="search"
              defaultValue={filters.q}
              placeholder="Name, email, phone or tag"
              className="h-11 w-full rounded-full border border-deep-ink/15 bg-white pl-9 pr-4 text-[15px] placeholder:text-slate"
            />
          </form>
        </div>

        <div className="hidden grid-cols-[minmax(0,1fr)_8rem_13rem_8rem_1.5rem] gap-4 border-b border-deep-ink/10 px-6 py-2.5 text-[12px] font-medium uppercase tracking-[-0.02em] text-slate md:grid">
          <span>User</span>
          <span>Status</span>
          <span>Credits used</span>
          <span>Last used</span>
          <span />
        </div>
        <ul className="divide-y divide-deep-ink/10">
          {shown.map((u) => (
            <li key={u.id}>
              <Link
                href={`${basePath}/users/${u.id}`}
                className="grid gap-3 px-4 py-4 transition-colors duration-200 hover:bg-soft-meadow/60 sm:px-6 md:grid-cols-[minmax(0,1fr)_8rem_13rem_8rem_1.5rem] md:items-center md:gap-4"
              >
                <span className="flex min-w-0 items-center gap-3">
                  <Avatar name={u.name} />
                  <span className="min-w-0">
                    <span className="block truncate text-[15px] font-medium">{u.name}</span>
                    <span className="block truncate text-[13px] text-slate">{u.email}</span>
                  </span>
                </span>
                <AccountBadge role={u.role} suspended={u.suspended} used={u.used} limit={u.limit} />
                <span className="flex items-center gap-3">
                  {u.limit !== null ? (
                    <Progress value={u.used} max={u.limit} label={`${u.used} of ${u.limit} credits`} tone={u.used >= u.limit ? "yellow" : "ink"} />
                  ) : (
                    <span className="block h-2 w-full rounded-full border border-dashed border-deep-ink/25" aria-hidden />
                  )}
                  <span className="w-12 shrink-0 text-right text-[13px] tabular-nums">
                    {u.used} / {u.limit ?? "∞"}
                  </span>
                </span>
                <span className="text-[13px] text-slate">{u.lastUse ? day(u.lastUse) : "Never"}</span>
                <ChevronRight className="hidden size-4 text-slate md:block" aria-hidden />
              </Link>
            </li>
          ))}
          {!shown.length && <li className="px-6 py-10 text-center text-[15px] text-slate">No users match.</li>}
        </ul>
      </Card>
    </>
  );
}

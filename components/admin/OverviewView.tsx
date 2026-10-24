import Link from "next/link";
import { Ban, Gauge, Sparkles, Users } from "lucide-react";
import type { ActivityEvent, AdminUserRow } from "@/lib/admin";
import UsageChart, { type DayPoint } from "./UsageChart";
import { AccountBadge, ago, Avatar, Card, CardBody, CardHeader, hostOf, PageHeading, Progress, StatCard } from "@/components/dashboard/ui";

const CHART_DAYS = 14;
const dayKey = (d: Date) => d.toISOString().slice(0, 10);

function perDay(events: ActivityEvent[], now: number): DayPoint[] {
  const days = Array.from({ length: CHART_DAYS }, (_, i) => new Date(now - (CHART_DAYS - 1 - i) * 86_400_000));
  const counts = new Map(days.map((d) => [dayKey(d), { done: 0, failed: 0 }]));
  for (const e of events) {
    const c = counts.get(e.at.slice(0, 10));
    if (c) c[e.status === "ok" ? "done" : "failed"]++;
  }
  return days.map((d) => ({ day: d.toLocaleDateString("en-GB", { day: "numeric", month: "short" }), ...counts.get(dayKey(d))! }));
}

export default function OverviewView({ users, events, basePath, now = Date.now() }: { users: AdminUserRow[]; events: ActivityEvent[]; basePath: string; now?: number }) {
  const limited = users.filter((u) => u.limit !== null);
  const allotted = limited.reduce((n, u) => n + u.limit!, 0);
  const usedOfAllotted = limited.reduce((n, u) => n + Math.min(u.used, u.limit!), 0);
  const pct = allotted ? Math.round((usedOfAllotted / allotted) * 100) : 0;
  const weekAgo = new Date(now - 7 * 86_400_000).toISOString();
  const today = dayKey(new Date(now));
  const names = new Map(users.map((u) => [u.id, u.name]));
  const ranked = [...users].sort((a, b) => b.used - a.used || a.name.localeCompare(b.name));

  return (
    <>
      <PageHeading title="Overview" description="Credits, activity and who uses the tool most." />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Users" value={users.length} hint={`+${users.filter((u) => u.joined >= weekAgo).length} joined this week`} icon={Users} />
        <StatCard
          label="Breakdowns run"
          value={users.reduce((n, u) => n + u.used, 0)}
          hint={`+${events.filter((e) => e.status === "ok" && e.at.startsWith(today)).length} today`}
          icon={Sparkles}
        />
        <StatCard label="Credits used" value={`${usedOfAllotted} / ${allotted}`} hint={`${pct}% of all credits · ${allotted - usedOfAllotted} left`} icon={Gauge}>
          <div className="mt-2">
            <Progress value={usedOfAllotted} max={allotted} label="Share of all credits used" tone={pct >= 100 ? "yellow" : "ink"} />
          </div>
        </StatCard>
        <StatCard
          label="Out of credits"
          value={limited.filter((u) => u.used >= u.limit!).length}
          hint={`${users.filter((u) => u.suspended).length} restricted`}
          icon={Ban}
        />
      </div>

      <Card aria-labelledby="chart-title">
        <CardHeader id="chart-title" title="Breakdowns over time" description={`Finished breakdowns and failed attempts per day, last ${CHART_DAYS} days`} />
        <CardBody>
          <UsageChart data={perDay(events, now)} />
        </CardBody>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card aria-labelledby="most-title">
          <CardHeader id="most-title" title="Who used the most" description="Credits used out of each person's limit" />
          <CardBody>
            {ranked.length ? (
              <ol className="flex flex-col gap-5">
                {ranked.map((u) => (
                  <li key={u.id} className="flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2">
                      <Link href={`${basePath}/users/${u.id}`} className="flex min-w-0 items-center gap-2.5 underline-offset-4 hover:underline">
                        <Avatar name={u.name} size="sm" />
                        <span className="truncate text-[15px] font-medium">{u.name}</span>
                      </Link>
                      <AccountBadge role={u.role} suspended={u.suspended} used={u.used} limit={u.limit} />
                    </div>
                    <div className="flex items-center gap-3">
                      {u.limit !== null ? (
                        <Progress value={u.used} max={u.limit} label={`${u.name}: ${u.used} of ${u.limit} credits`} tone={u.used >= u.limit ? "yellow" : "ink"} />
                      ) : (
                        <span className="block h-2 w-full rounded-full border border-dashed border-deep-ink/25" aria-hidden />
                      )}
                      <span className="w-16 shrink-0 text-right text-[13px] tabular-nums text-slate">
                        {u.used} / {u.limit ?? "∞"}
                      </span>
                    </div>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-[15px] text-slate">No users yet.</p>
            )}
          </CardBody>
        </Card>

        <Card aria-labelledby="activity-title">
          <CardHeader id="activity-title" title="Recent activity" description="The latest reels people broke down" />
          <CardBody>
            {events.length ? (
              <ol className="flex flex-col gap-4">
                {events.slice(0, 8).map((e) => {
                  const name = names.get(e.userId) ?? "Deleted user";
                  return (
                    <li key={e.id}>
                      <Link href={`${basePath}/users/${e.userId}#reel-${e.id}`} className="-m-2 flex items-start gap-3 rounded-xl p-2 transition-colors duration-200 hover:bg-soft-meadow">
                        <Avatar name={name} size="sm" />
                        <span className="min-w-0 flex-1">
                          <span className="block text-[14px] leading-snug">
                            <span className="font-medium">{name}</span>{" "}
                            <span className="text-slate">{e.status === "ok" ? "broke down" : "couldn't break down"}</span>{" "}
                            <span className="break-all">{hostOf(e.url)}</span>
                          </span>
                          <span className="block text-[12px] text-slate">
                            {ago(e.at, now)}
                            {e.error && ` · ${e.error}`}
                          </span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ol>
            ) : (
              <p className="text-[15px] text-slate">No activity in the last 30 days.</p>
            )}
          </CardBody>
        </Card>
      </div>
    </>
  );
}

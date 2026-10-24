import { redirect } from "next/navigation";
import { Ban, Gauge, Sparkles, Wallet } from "lucide-react";
import ReelHistory from "@/components/dashboard/ReelHistory";
import { Card, CardBody, CardHeader, LoadError, PageHeading, Progress, StatCard } from "@/components/dashboard/ui";
import { listMyEvents } from "@/lib/account";
import { getCurrentUser } from "@/lib/auth";
import { AppError } from "@/lib/errors";
import { getUsage } from "@/lib/usage";

export default async function HistoryPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/settings/history");
  try {
    const [events, usage] = await Promise.all([listMyEvents(), getUsage(user).catch(() => null)]);
    const done = events.filter((e) => e.status === "ok").length;
    const limit = usage?.limit ?? null;
    const used = usage?.used ?? done;
    return (
      <>
        <PageHeading title="Credits & history" description="What you've used, and every reel you've broken down." />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Credits used" value={limit !== null ? `${used} / ${limit}` : used} hint={limit !== null ? "Out of your total credits" : "Unlimited account"} icon={Gauge}>
            {limit !== null && (
              <div className="mt-2">
                <Progress value={used} max={limit} label={`${used} of ${limit} credits used`} tone={used >= limit ? "yellow" : "ink"} />
              </div>
            )}
          </StatCard>
          <StatCard label="Credits left" value={limit !== null ? Math.max(0, limit - used) : "∞"} hint={limit !== null && used >= limit ? "Ask the admin for more" : "Each breakdown uses one"} icon={Wallet} />
          <StatCard label="Breakdowns" value={done} hint="Finished and saved here" icon={Sparkles} />
          <StatCard label="Failed attempts" value={events.length - done} hint="These didn't use a credit" icon={Ban} />
        </div>
        <Card aria-labelledby="history-title">
          <CardHeader id="history-title" title={`Your reels (${events.length})`} description="Click one to see the full breakdown you got." />
          <CardBody>
            <ReelHistory events={events} who="You" />
          </CardBody>
        </Card>
      </>
    );
  } catch (err) {
    return <LoadError message={err instanceof AppError ? err.message : "Couldn't load your history."} />;
  }
}

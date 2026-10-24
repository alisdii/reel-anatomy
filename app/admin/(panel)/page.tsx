import OverviewView from "@/components/admin/OverviewView";
import { LoadError } from "@/components/dashboard/ui";
import { listUsersWithUsage, recentEvents } from "@/lib/admin";
import { requireAdmin } from "@/lib/auth";
import { AppError } from "@/lib/errors";

export default async function AdminOverviewPage() {
  // Pages check too: a layout alone doesn't protect what a page renders.
  await requireAdmin();
  try {
    const [users, events] = await Promise.all([listUsersWithUsage(), recentEvents()]);
    return <OverviewView users={users} events={events} basePath="/admin" />;
  } catch (err) {
    return <LoadError message={err instanceof AppError ? err.message : "Couldn't load the overview."} />;
  }
}

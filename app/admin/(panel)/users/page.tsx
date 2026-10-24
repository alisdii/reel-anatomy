import UsersView from "@/components/admin/UsersView";
import { LoadError } from "@/components/dashboard/ui";
import { listUsersWithUsage } from "@/lib/admin";
import { readFilters } from "@/lib/admin-filters";
import { requireAdmin } from "@/lib/auth";
import { AppError } from "@/lib/errors";

export default async function AdminUsersPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdmin();
  const filters = readFilters(await searchParams);
  try {
    const users = await listUsersWithUsage();
    const qs = filters.q ? `?${new URLSearchParams({ q: filters.q })}` : "";
    return <UsersView users={users} filters={filters} basePath="/admin" exportHref={`/admin/export${qs}`} />;
  } catch (err) {
    return <LoadError message={err instanceof AppError ? err.message : "Couldn't load users."} />;
  }
}

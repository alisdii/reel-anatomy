import type { AdminUserRow, CrmStatus } from "./admin";

// Shared by the dashboard and the CSV export, so the download matches what's on screen.
export const CRM_STATUSES = ["new", "contacted", "active", "paying", "churned"] as const satisfies readonly CrmStatus[];

export type Filters = { q: string; status: CrmStatus | "" };

export function readFilters(params: Record<string, string | string[] | undefined>): Filters {
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  const status = one(params.status);
  return { q: one(params.q).slice(0, 100), status: (CRM_STATUSES as readonly string[]).includes(status) ? (status as CrmStatus) : "" };
}

export function filterUsers(users: AdminUserRow[], { q, status }: Filters) {
  const needle = q.toLowerCase();
  return users.filter(
    (u) =>
      (!status || u.status === status) &&
      (!needle || [u.name, u.email, u.phone, ...u.tags].some((v) => v.toLowerCase().includes(needle)))
  );
}

import { listUsersWithUsage } from "@/lib/admin";
import { filterUsers, readFilters } from "@/lib/admin-filters";
import { getCurrentUser, isAdmin } from "@/lib/auth";
import { errorResponse } from "@/lib/errors";

// Quotes every cell, and stops spreadsheet apps from running cells that start like a formula.
const cell = (v: unknown) => {
  const s = String(v ?? "");
  return `"${(/^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
};

export async function GET(req: Request) {
  try {
    const me = await getCurrentUser();
    if (!me || !isAdmin(me.role)) return new Response("Not found", { status: 404 });
    const filters = readFilters(Object.fromEntries(new URL(req.url).searchParams));
    const users = filterUsers(await listUsersWithUsage(), filters);
    const header = ["Name", "Email", "Phone", "Age", "Role", "Status", "Tags", "Breakdowns used", "Limit", "Failed", "Joined", "Last used"];
    const rows = users.map((u) => [
      u.name, u.email, u.phone, u.age, u.role, u.status, u.tags.join("; "),
      u.used, u.limit ?? "unlimited", u.failed, u.joined, u.lastUse ?? "",
    ]);
    const csv = [header, ...rows].map((r) => r.map(cell).join(",")).join("\r\n");
    return new Response(`﻿${csv}`, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="contacts-${new Date().toISOString().slice(0, 10)}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    return errorResponse(err);
  }
}

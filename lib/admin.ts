import "server-only";
import { isAdmin, type Role } from "./auth";
import type { Breakdown } from "./breakdown";
import { AppError } from "./errors";
import { createAdminClient } from "./supabase/admin";
import { isAdminConfigured } from "./supabase/config";

// Everything here reads or changes every account: callers must check requireAdmin() first.

export type CrmStatus = "new" | "contacted" | "active" | "paying" | "churned";

export type AdminUserRow = {
  id: string;
  email: string;
  name: string;
  phone: string;
  age: number;
  role: Role;
  suspended: boolean;
  status: CrmStatus;
  tags: string[];
  used: number;
  failed: number;
  limit: number | null; // null = unlimited
  joined: string;
  lastUse: string | null;
};

export type UsageEvent = {
  id: string;
  userId: string;
  url: string;
  status: "ok" | "error";
  model: string | null;
  lang: string | null;
  transcript: string | null;
  breakdown: Breakdown | null;
  error: string | null;
  at: string;
};

export type Note = { id: string; body: string; author: string; at: string };

function db() {
  if (!isAdminConfigured()) throw new AppError("Add SUPABASE_SERVICE_ROLE_KEY to .env to use the admin dashboard.", 503);
  return createAdminClient();
}

function check(label: string, error: { message: string } | null) {
  if (error) {
    console.error(`${label} failed:`, error.message);
    throw new AppError(`Couldn't load ${label}.`, 502);
  }
}

const EVENT_COLUMNS = "id, user_id, url, status, model, lang, transcript, breakdown, error, created_at";

function toEvent(r: Record<string, unknown>): UsageEvent {
  return {
    id: r.id as string,
    userId: r.user_id as string,
    url: (r.url as string) ?? "",
    status: r.status as "ok" | "error",
    model: (r.model as string) ?? null,
    lang: (r.lang as string) ?? null,
    transcript: (r.transcript as string) ?? null,
    breakdown: (r.breakdown as Breakdown) ?? null,
    error: (r.error as string) ?? null,
    at: r.created_at as string,
  };
}

export async function listUsersWithUsage(): Promise<AdminUserRow[]> {
  const client = db();
  const [auth, profiles, events, crm] = await Promise.all([
    client.auth.admin.listUsers({ perPage: 1000 }),
    client.from("profiles").select("id, first_name, surname, age, phone, role, usage_limit, suspended_at, created_at"),
    client.from("usage_events").select("user_id, status, created_at"),
    client.from("crm_contacts").select("user_id, status, tags"),
  ]);
  check("users", auth.error ?? profiles.error ?? events.error ?? crm.error);

  const used = new Map<string, number>();
  const failed = new Map<string, number>();
  const lastUse = new Map<string, string>();
  for (const e of events.data ?? []) {
    const counter = e.status === "ok" ? used : failed;
    counter.set(e.user_id, (counter.get(e.user_id) ?? 0) + 1);
    if (!lastUse.has(e.user_id) || e.created_at > lastUse.get(e.user_id)!) lastUse.set(e.user_id, e.created_at);
  }
  const emails = new Map(auth.data.users.map((u) => [u.id, u.email ?? ""]));
  const contacts = new Map((crm.data ?? []).map((c) => [c.user_id, c]));

  const order: Record<Role, number> = { owner: 0, admin: 1, user: 2 };
  return (profiles.data ?? [])
    .map((p) => {
      const role = p.role as Role;
      const c = contacts.get(p.id);
      return {
        id: p.id,
        email: emails.get(p.id) ?? "",
        name: `${p.first_name} ${p.surname}`,
        phone: p.phone,
        age: p.age,
        role,
        suspended: Boolean(p.suspended_at),
        status: (c?.status as CrmStatus) ?? "new",
        tags: c?.tags ?? [],
        used: used.get(p.id) ?? 0,
        failed: failed.get(p.id) ?? 0,
        limit: isAdmin(role) ? null : p.usage_limit,
        joined: p.created_at,
        lastUse: lastUse.get(p.id) ?? null,
      };
    })
    .sort((a, b) => order[a.role] - order[b.role] || b.joined.localeCompare(a.joined));
}

export async function getContact(userId: string) {
  const client = db();
  const [user, events, notes] = await Promise.all([
    listUsersWithUsage().then((rows) => rows.find((r) => r.id === userId) ?? null),
    client.from("usage_events").select(EVENT_COLUMNS).eq("user_id", userId).order("created_at", { ascending: false }),
    client.from("crm_notes").select("id, body, author_id, created_at").eq("user_id", userId).order("created_at", { ascending: false }),
  ]);
  if (!user) return null;
  check("activity", events.error ?? notes.error);

  const authorIds = [...new Set((notes.data ?? []).map((n) => n.author_id).filter(Boolean))];
  const { data: authors } = authorIds.length
    ? await client.from("profiles").select("id, first_name").in("id", authorIds)
    : { data: [] };
  const authorName = new Map((authors ?? []).map((a) => [a.id, a.first_name]));
  const { data: authUser } = await client.auth.admin.getUserById(userId);

  return {
    user,
    lastSignIn: authUser?.user?.last_sign_in_at ?? null,
    events: (events.data ?? []).map(toEvent),
    notes: (notes.data ?? []).map(
      (n): Note => ({ id: n.id, body: n.body, author: authorName.get(n.author_id) ?? "Admin", at: n.created_at })
    ),
  };
}

function write(label: string, error: { code?: string; message: string } | null) {
  if (error) {
    console.error(`${label} failed:`, error.code, error.message);
    throw new AppError(`Couldn't save the ${label}.`, 502);
  }
}

export async function setUsageLimit(userId: string, limit: number | null): Promise<void> {
  // Only plain users have a limit; owner and admins are always unlimited.
  const { data, error } = await db().from("profiles").update({ usage_limit: limit }).eq("id", userId).eq("role", "user").select("id");
  write("limit", error);
  if (!data?.length) throw new AppError("That user doesn't exist or isn't a regular user.", 404);
}

export async function setCrm(userId: string, fields: { status?: CrmStatus; tags?: string[] }): Promise<void> {
  const { error } = await db()
    .from("crm_contacts")
    .upsert({ user_id: userId, ...fields, updated_at: new Date().toISOString() }, { onConflict: "user_id" });
  write("contact", error);
}

export async function addNote(userId: string, authorId: string, body: string): Promise<void> {
  const { error } = await db().from("crm_notes").insert({ user_id: userId, author_id: authorId, body });
  write("note", error);
}

export async function deleteNote(noteId: string): Promise<void> {
  const { error } = await db().from("crm_notes").delete().eq("id", noteId);
  write("note", error);
}

export async function setRole(userId: string, role: "admin" | "user"): Promise<void> {
  // The owner row is never touched here; ownership only changes with `npm run set-role`.
  const { data, error } = await db().from("profiles").update({ role }).eq("id", userId).neq("role", "owner").select("id");
  write("role", error);
  if (!data?.length) throw new AppError("That user doesn't exist or is the owner.", 404);
}

export async function setSuspended(userId: string, suspended: boolean, allowAdmins: boolean): Promise<void> {
  const roles = allowAdmins ? ["user", "admin"] : ["user"];
  const { data, error } = await db()
    .from("profiles")
    .update({ suspended_at: suspended ? new Date().toISOString() : null })
    .eq("id", userId)
    .in("role", roles)
    .select("id");
  write("restriction", error);
  if (!data?.length) throw new AppError("You can't restrict this account.", 403);
}

// Removes the login and, through the database's cascades, their profile, history, usage and CRM records.
export async function deleteAccount(userId: string): Promise<void> {
  const client = db();
  const { data: profile } = await client.from("profiles").select("role").eq("id", userId).maybeSingle();
  if (profile?.role === "owner") throw new AppError("The owner account can't be deleted.", 403);
  const { error } = await client.auth.admin.deleteUser(userId);
  write("deletion", error);
}

export type ActivityEvent = Pick<UsageEvent, "id" | "userId" | "url" | "status" | "error" | "at">;

// Every attempt in the last `days` days, newest first. Feeds the chart and the activity list.
export async function recentEvents(days = 30): Promise<ActivityEvent[]> {
  const since = new Date(Date.now() - days * 86_400_000).toISOString();
  const { data, error } = await db()
    .from("usage_events")
    .select("id, user_id, url, status, error, created_at")
    .gte("created_at", since)
    .order("created_at", { ascending: false })
    .limit(5000);
  check("activity", error);
  return (data ?? []).map((r) => ({
    id: r.id,
    userId: r.user_id,
    url: r.url ?? "",
    status: r.status,
    error: r.error,
    at: r.created_at,
  }));
}

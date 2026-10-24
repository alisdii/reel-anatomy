"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { addNote, deleteAccount, deleteNote, setCrm, setRole, setSuspended, setUsageLimit, type CrmStatus } from "@/lib/admin";
import { CRM_STATUSES } from "@/lib/admin-filters";
import { requireAdmin, requireOwner } from "@/lib/auth";
import { AppError } from "@/lib/errors";

import type { FormState } from "@/components/dashboard/form-kit";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const field = (formData: FormData, key: string) => String(formData.get(key) ?? "").trim();

// Every action re-checks admin rights: server actions are public endpoints, whatever page shows the form.
async function run(formData: FormData, save: (userId: string) => Promise<void | FormState>): Promise<FormState> {
  await requireAdmin();
  const userId = field(formData, "userId");
  if (!UUID.test(userId)) return { error: "Unknown user." };
  try {
    const result = await save(userId);
    if (result?.error) return result;
  } catch (err) {
    return { error: err instanceof AppError ? err.message : "Couldn't save that." };
  }
  revalidatePath("/admin", "layout");
  return { ok: true };
}

export async function updateLimit(_prev: FormState, formData: FormData): Promise<FormState> {
  return run(formData, async (userId) => {
    const raw = field(formData, "limit");
    // Blank means unlimited.
    const limit = raw === "" ? null : Number(raw);
    if (limit !== null && (!Number.isInteger(limit) || limit < 0 || limit > 100_000)) {
      return { error: "Use a whole number from 0 to 100,000, or leave it blank for unlimited." };
    }
    await setUsageLimit(userId, limit);
  });
}

export async function updateStatus(_prev: FormState, formData: FormData): Promise<FormState> {
  return run(formData, async (userId) => {
    const status = field(formData, "status") as CrmStatus;
    if (!CRM_STATUSES.includes(status)) return { error: "Pick a status from the list." };
    await setCrm(userId, { status });
  });
}

export async function updateTags(_prev: FormState, formData: FormData): Promise<FormState> {
  return run(formData, async (userId) => {
    const tags = [...new Set(field(formData, "tags").split(",").map((t) => t.trim().toLowerCase()).filter(Boolean))];
    if (tags.length > 20 || tags.some((t) => t.length > 30)) return { error: "Up to 20 tags, 30 characters each." };
    await setCrm(userId, { tags });
  });
}

export async function createNote(_prev: FormState, formData: FormData): Promise<FormState> {
  return run(formData, async (userId) => {
    const body = field(formData, "body");
    if (!body || body.length > 5000) return { error: "Write a note (up to 5,000 characters)." };
    const me = await requireAdmin();
    await addNote(userId, me.id, body);
  });
}

export async function removeNote(_prev: FormState, formData: FormData): Promise<FormState> {
  return run(formData, async () => {
    const noteId = field(formData, "noteId");
    if (!UUID.test(noteId)) return { error: "Unknown note." };
    await deleteNote(noteId);
  });
}

export async function changeRole(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireOwner();
  return run(formData, async (userId) => {
    const role = field(formData, "role");
    if (role !== "admin" && role !== "user") return { error: "Unknown role." };
    await setRole(userId, role);
  });
}

export async function changeRestriction(_prev: FormState, formData: FormData): Promise<FormState> {
  const me = await requireAdmin();
  return run(formData, async (userId) => {
    if (userId === me.id) return { error: "You can't restrict yourself." };
    // Admins can restrict regular users; only the owner can restrict another admin.
    await setSuspended(userId, field(formData, "suspend") === "1", me.role === "owner");
  });
}

export async function removeAccount(_prev: FormState, formData: FormData): Promise<FormState> {
  const me = await requireOwner();
  const userId = field(formData, "userId");
  if (userId === me.id) return { error: "You can't delete your own account here." };
  if (field(formData, "confirm").toLowerCase() !== field(formData, "email").toLowerCase()) {
    return { error: "Type the user's email exactly to confirm." };
  }
  const result = await run(formData, (id) => deleteAccount(id));
  if (result.error) return result;
  redirect("/admin/users");
}

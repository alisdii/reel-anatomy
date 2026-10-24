"use client";

import { useState } from "react";
import { changeRestriction, changeRole, removeAccount } from "@/app/admin/actions";
import type { Role } from "@/lib/auth";
import { button, Feedback, input, useForm } from "./Forms";

const outline =
  "min-h-11 shrink-0 rounded-full border border-deep-ink/25 bg-white px-4 text-[14px] font-medium transition-colors duration-200 hover:bg-deep-ink hover:text-white disabled:opacity-70";

function RoleForm({ userId, role }: { userId: string; role: Role }) {
  const [state, action, pending] = useForm(changeRole);
  const next = role === "admin" ? "user" : "admin";
  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="userId" value={userId} />
      <input type="hidden" name="role" value={next} />
      <button type="submit" disabled={pending} className={outline}>
        {pending ? "Saving…" : next === "admin" ? "Make admin" : "Remove admin"}
      </button>
      <Feedback state={state} pending={pending} />
    </form>
  );
}

function RestrictForm({ userId, suspended }: { userId: string; suspended: boolean }) {
  const [state, action, pending] = useForm(changeRestriction);
  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="userId" value={userId} />
      <input type="hidden" name="suspend" value={suspended ? "0" : "1"} />
      <button type="submit" disabled={pending} className={suspended ? button : outline}>
        {pending ? "Saving…" : suspended ? "Lift restriction" : "Restrict"}
      </button>
      <Feedback state={state} pending={pending} />
    </form>
  );
}

function DeleteForm({ userId, email }: { userId: string; email: string }) {
  const [state, action, pending] = useForm(removeAccount);
  const [open, setOpen] = useState(false);
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className={outline}>
        Delete account…
      </button>
    );
  }
  return (
    <form action={action} className="grid w-full gap-2 rounded-2xl border-2 border-deep-ink bg-white p-4">
      <input type="hidden" name="userId" value={userId} />
      <input type="hidden" name="email" value={email} />
      <label htmlFor="confirm-delete" className="text-[14px] leading-[1.5]">
        This permanently deletes their login, history, usage and notes. Type <strong className="break-all">{email}</strong> to confirm.
      </label>
      <input id="confirm-delete" name="confirm" autoComplete="off" className={input} />
      <div className="flex flex-wrap items-center gap-2">
        <button type="submit" disabled={pending} className={button}>
          {pending ? "Deleting…" : "Delete for good"}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="min-h-11 px-3 text-[14px] font-medium underline underline-offset-4">
          Cancel
        </button>
        <Feedback state={state} pending={pending} />
      </div>
    </form>
  );
}

// What the viewer may do depends on both roles: the owner can do everything to anyone but themself,
// admins can only restrict regular users.
export default function AccountActions({
  userId,
  email,
  role,
  suspended,
  viewer,
}: {
  userId: string;
  email: string;
  role: Role;
  suspended: boolean;
  viewer: { id: string; role: Role };
}) {
  if (role === "owner" || userId === viewer.id) {
    return <p className="text-[15px] text-slate">{role === "owner" ? "The owner account can't be changed here." : "This is you."}</p>;
  }
  const owner = viewer.role === "owner";
  const canRestrict = owner || role === "user";
  if (!owner && !canRestrict) return <p className="text-[15px] text-slate">Only the owner can change another admin.</p>;
  return (
    <div className="grid justify-items-start gap-3">
      {owner && <RoleForm userId={userId} role={role} />}
      {canRestrict && <RestrictForm userId={userId} suspended={suspended} />}
      {owner && <DeleteForm userId={userId} email={email} />}
    </div>
  );
}

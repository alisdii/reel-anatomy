"use client";

import { useActionState, useEffect, useRef } from "react";
import {
  createNote,
  removeNote,
  updateLimit,
  updateStatus,
  updateTags,
  type FormState,
} from "@/app/admin/actions";
import type { CrmStatus } from "@/lib/admin";

export type Action = (prev: FormState, formData: FormData) => Promise<FormState>;

export const input = "min-h-11 rounded-full border border-deep-ink/20 bg-white px-4 text-base";
export const button =
  "min-h-11 shrink-0 rounded-full bg-deep-ink px-4 text-[14px] font-medium text-white transition-colors duration-200 hover:bg-charcoal disabled:opacity-70";

export function Feedback({ state, pending }: { state: FormState; pending: boolean }) {
  return (
    <span aria-live="polite" className="text-[13px] text-slate">
      {state.error ? <span className="text-deep-ink">{state.error}</span> : state.ok && !pending ? "Saved" : ""}
    </span>
  );
}

export function useForm(action: Action) {
  return useActionState<FormState, FormData>(action, {});
}

export function LimitForm({ userId, email, limit }: { userId: string; email: string; limit: number | null }) {
  const [state, action, pending] = useForm(updateLimit);
  return (
    <form action={action} className="flex items-center gap-2 whitespace-nowrap">
      <input type="hidden" name="userId" value={userId} />
      <label className="sr-only" htmlFor={`limit-${userId}`}>
        Breakdown limit for {email}
      </label>
      <input
        id={`limit-${userId}`}
        name="limit"
        type="number"
        min={0}
        max={100000}
        inputMode="numeric"
        defaultValue={limit ?? ""}
        placeholder="∞"
        className={`${input} w-20 px-3`}
      />
      <button type="submit" disabled={pending} className={button}>
        {pending ? "Saving…" : "Save"}
      </button>
      <Feedback state={state} pending={pending} />
    </form>
  );
}

export function StatusForm({ userId, status, statuses }: { userId: string; status: CrmStatus; statuses: readonly CrmStatus[] }) {
  const [state, action, pending] = useForm(updateStatus);
  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="userId" value={userId} />
      <label htmlFor="crm-status" className="sr-only">
        Pipeline status
      </label>
      {/* Saves as soon as a new status is picked. */}
      <select
        id="crm-status"
        name="status"
        defaultValue={status}
        onChange={(e) => e.currentTarget.form?.requestSubmit()}
        disabled={pending}
        className={`${input} capitalize`}
      >
        {statuses.map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </select>
      <Feedback state={state} pending={pending} />
    </form>
  );
}

export function TagsForm({ userId, tags }: { userId: string; tags: string[] }) {
  const [state, action, pending] = useForm(updateTags);
  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="userId" value={userId} />
      <label htmlFor="crm-tags" className="sr-only">
        Tags, separated by commas
      </label>
      <input id="crm-tags" name="tags" defaultValue={tags.join(", ")} placeholder="lead, vip, coach" className={`${input} min-w-0 flex-1`} />
      <button type="submit" disabled={pending} className={button}>
        {pending ? "Saving…" : "Save tags"}
      </button>
      <Feedback state={state} pending={pending} />
    </form>
  );
}

export function NoteForm({ userId }: { userId: string }) {
  const [state, action, pending] = useForm(createNote);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) ref.current?.reset();
  }, [state]);
  return (
    <form ref={ref} action={action} className="grid gap-2">
      <input type="hidden" name="userId" value={userId} />
      <label htmlFor="crm-note" className="sr-only">
        New note
      </label>
      <textarea
        id="crm-note"
        name="body"
        required
        maxLength={5000}
        rows={3}
        placeholder="Called them, interested in the paid plan…"
        className="rounded-2xl border border-deep-ink/20 bg-white px-4 py-3 text-[15px]"
      />
      <div className="flex items-center gap-3">
        <button type="submit" disabled={pending} className={button}>
          {pending ? "Adding…" : "Add note"}
        </button>
        <Feedback state={state} pending={pending} />
      </div>
    </form>
  );
}

export function DeleteNoteButton({ userId, noteId }: { userId: string; noteId: string }) {
  const [state, action, pending] = useForm(removeNote);
  return (
    <form action={action} className="flex items-center gap-2">
      <input type="hidden" name="userId" value={userId} />
      <input type="hidden" name="noteId" value={noteId} />
      <button type="submit" disabled={pending} className="min-h-11 rounded-full px-3 text-[13px] font-medium underline underline-offset-4">
        {pending ? "Deleting…" : "Delete"}
      </button>
      {state.error && <span className="text-[13px]">{state.error}</span>}
    </form>
  );
}

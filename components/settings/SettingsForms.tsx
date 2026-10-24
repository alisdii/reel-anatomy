"use client";

import { useEffect, useRef, useState } from "react";
import { changeEmail, changePassword, deleteMyAccount } from "@/app/settings/actions";
import { button, Feedback, outline, useForm } from "@/components/dashboard/form-kit";

const field = "min-h-11 w-full rounded-full border border-deep-ink/20 bg-white px-4 text-base";

function Field({ id, label, ...props }: { id: string; label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-[14px] font-medium">
        {label}
      </label>
      <input id={id} className={field} {...props} />
    </div>
  );
}

// Clears the form after a successful save, so passwords don't linger in the inputs.
function useResetOnSuccess(ok: boolean | undefined) {
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (ok) ref.current?.reset();
  }, [ok]);
  return ref;
}

export function PasswordForm() {
  const [state, action, pending] = useForm(changePassword);
  const ref = useResetOnSuccess(state.ok);
  return (
    <form ref={ref} action={action} className="grid max-w-md gap-4">
      <Field id="pw-current" name="current" label="Current password" type="password" autoComplete="current-password" required />
      <Field id="pw-next" name="next" label="New password" type="password" autoComplete="new-password" minLength={8} maxLength={72} required />
      <Field id="pw-confirm" name="confirm" label="Repeat new password" type="password" autoComplete="new-password" minLength={8} maxLength={72} required />
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={pending} className={button}>
          {pending ? "Saving…" : "Change password"}
        </button>
        <Feedback state={state} pending={pending} />
      </div>
    </form>
  );
}

export function EmailForm({ current }: { current: string }) {
  const [state, action, pending] = useForm(changeEmail);
  const ref = useResetOnSuccess(state.ok);
  return (
    <form ref={ref} action={action} className="grid max-w-md gap-4">
      <p className="text-[14px] text-slate">
        Now: <span className="font-medium text-deep-ink">{current}</span>
      </p>
      <Field id="em-new" name="email" label="New email" type="email" autoComplete="email" required />
      <Field id="em-password" name="password" label="Your password" type="password" autoComplete="current-password" required />
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={pending} className={button}>
          {pending ? "Sending…" : "Change email"}
        </button>
        <Feedback state={state} pending={pending} />
      </div>
    </form>
  );
}

export function DeleteAccountForm({ email }: { email: string }) {
  const [state, action, pending] = useForm(deleteMyAccount);
  const [open, setOpen] = useState(false);
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className={outline}>
        Delete my account…
      </button>
    );
  }
  return (
    <form action={action} className="grid max-w-md gap-4 rounded-2xl border-2 border-deep-ink bg-white p-5">
      <p className="text-[14px] leading-[1.5]">
        This permanently deletes your account, your saved breakdowns and your usage history. It can&apos;t be undone.
      </p>
      <Field id="del-confirm" name="confirm" label={`Type ${email} to confirm`} autoComplete="off" required />
      <Field id="del-password" name="password" label="Your password" type="password" autoComplete="current-password" required />
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={pending} className={button}>
          {pending ? "Deleting…" : "Delete forever"}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="min-h-11 px-3 text-[14px] font-medium underline underline-offset-4">
          Cancel
        </button>
        <Feedback state={state} pending={pending} />
      </div>
    </form>
  );
}

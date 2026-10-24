"use client";

import { useActionState, useEffect, useRef } from "react";
import { adminSignIn } from "@/app/admin/login/actions";
import { Field, FormMessage, PasswordField, SubmitButton } from "@/components/auth/Field";
import type { AuthState } from "@/lib/auth-types";

export default function AdminLoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(adminSignIn, {});
  const messageRef = useRef<HTMLDivElement>(null);
  const errors = state.fieldErrors ?? {};

  useEffect(() => {
    if (state.message) messageRef.current?.focus();
  }, [state]);

  return (
    <form action={action} noValidate className="space-y-5">
      <FormMessage message={state.message} innerRef={messageRef} />
      <input type="hidden" name="next" value={next} />
      <Field id="email" name="email" label="Email" type="email" autoComplete="email" inputMode="email" defaultValue={state.values?.email} error={errors.email} />
      <PasswordField id="password" name="password" label="Password" autoComplete="current-password" error={errors.password} />
      <SubmitButton pending={pending} pendingLabel="Signing in…">
        Sign in to admin
      </SubmitButton>
    </form>
  );
}

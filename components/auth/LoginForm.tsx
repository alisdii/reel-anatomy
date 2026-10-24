"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef } from "react";
import { signIn } from "@/app/auth/actions";
import type { AuthState } from "@/lib/auth-types";
import { Field, FormMessage, PasswordField, SubmitButton } from "./Field";

export default function LoginForm({ next, notice }: { next: string; notice?: string }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(signIn, {});
  const messageRef = useRef<HTMLDivElement>(null);
  const errors = state.fieldErrors ?? {};

  useEffect(() => {
    if (state.message) messageRef.current?.focus();
  }, [state]);

  return (
    <form action={action} noValidate className="space-y-5">
      {notice === "confirmed" && (
        <p role="status" className="rounded-3xl bg-white p-4 text-[15px] leading-[1.5]">
          Your email is confirmed. Log in to continue.
        </p>
      )}
      <FormMessage message={state.message} innerRef={messageRef} />
      <input type="hidden" name="next" value={next} />
      <Field
        id="email"
        name="email"
        label="Email"
        type="email"
        autoComplete="email"
        inputMode="email"
        defaultValue={state.values?.email}
        error={errors.email}
      />
      <PasswordField id="password" name="password" label="Password" autoComplete="current-password" error={errors.password} />
      <SubmitButton pending={pending} pendingLabel="Logging in…">
        Log in
      </SubmitButton>
      <p className="text-center text-[15px]">
        New here?{" "}
        <Link href="/signup" className="font-medium underline underline-offset-4">
          Create an account
        </Link>
      </p>
    </form>
  );
}

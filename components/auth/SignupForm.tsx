"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef } from "react";
import { signUp } from "@/app/auth/actions";
import type { AuthState } from "@/lib/auth-types";
import { Field, FormMessage, PasswordField, SubmitButton } from "./Field";
import PhoneField from "./PhoneField";

export default function SignupForm() {
  const [state, action, pending] = useActionState<AuthState, FormData>(signUp, {});
  const messageRef = useRef<HTMLDivElement>(null);
  const errors = state.fieldErrors ?? {};
  const v = state.values ?? {};

  useEffect(() => {
    if (state.message) messageRef.current?.focus();
  }, [state]);

  if (state.checkEmail) {
    return (
      <div role="status" className="space-y-3">
        <h2 className="font-hedvig text-[28px] leading-[1.15] tracking-[-0.01em]">Check your inbox</h2>
        <p className="text-base leading-[1.5]">
          We sent a confirmation link to <strong className="font-medium">{state.checkEmail}</strong>. Open it to finish creating your
          account, then log in.
        </p>
        <p className="text-[14px] text-slate">Nothing there after a few minutes? Look in your spam folder.</p>
        <Link
          href="/login"
          className="mt-2 inline-flex min-h-12 items-center rounded-full bg-deep-ink px-6 text-base font-medium text-white transition-colors duration-200 hover:bg-charcoal"
        >
          Go to log in
        </Link>
      </div>
    );
  }

  return (
    <form action={action} noValidate className="space-y-5">
      <FormMessage message={state.message} innerRef={messageRef} />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="firstName" name="firstName" label="First name" autoComplete="given-name" defaultValue={v.firstName} error={errors.firstName} maxLength={50} />
        <Field id="surname" name="surname" label="Surname" autoComplete="family-name" defaultValue={v.surname} error={errors.surname} maxLength={50} />
      </div>
      <div className="grid gap-5 sm:grid-cols-[6rem_1fr]">
        <Field id="age" name="age" label="Age" inputMode="numeric" autoComplete="off" defaultValue={v.age} error={errors.age} maxLength={3} />
        <PhoneField defaultCountry={v.phoneCountry} defaultNumber={v.phone} error={errors.phone} />
      </div>
      <Field id="email" name="email" label="Email" type="email" inputMode="email" autoComplete="email" defaultValue={v.email} error={errors.email} />
      <PasswordField id="password" name="password" label="Password" autoComplete="new-password" error={errors.password} hint="At least 8 characters." />
      <SubmitButton pending={pending} pendingLabel="Creating your account…">
        Create account
      </SubmitButton>
      <p className="text-center text-[15px]">
        Already have an account?{" "}
        <Link href="/login" className="font-medium underline underline-offset-4">
          Log in
        </Link>
      </p>
    </form>
  );
}

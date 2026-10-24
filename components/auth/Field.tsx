"use client";

import { useState } from "react";

type FieldProps = {
  id: string;
  name: string;
  label: string;
  type?: string;
  autoComplete?: string;
  inputMode?: "text" | "numeric" | "tel" | "email";
  defaultValue?: string;
  hint?: string;
  error?: string;
  maxLength?: number;
  placeholder?: string;
};

export const inputClass = (error?: string) =>
  `min-h-12 w-full rounded-full bg-white px-5 py-3 text-base text-deep-ink placeholder:text-slate ${
    error ? "border-2 border-deep-ink" : "border border-black"
  }`;

export function Label({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <label htmlFor={id} className="text-[14px] font-medium">
      {children}
    </label>
  );
}

export function Messages({ id, hint, error }: { id: string; hint?: string; error?: string }) {
  return (
    <>
      {hint && !error && (
        <p id={`${id}-hint`} className="mt-1.5 px-2 text-[14px] text-slate">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="mt-1.5 flex items-start gap-2 px-2 text-[14px] font-medium">
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" className="mt-0.5 shrink-0">
            <circle cx="8" cy="8" r="8" fill="#ffe228" />
            <path d="M8 4.5v4.2M8 11v.1" stroke="#130e30" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
          {error}
        </p>
      )}
    </>
  );
}

const describedBy = (id: string, hint?: string, error?: string) =>
  error ? `${id}-error` : hint ? `${id}-hint` : undefined;

export function Field({ id, name, label, type = "text", hint, error, ...rest }: FieldProps) {
  return (
    <div>
      <Label id={id}>{label}</Label>
      <input
        id={id}
        name={name}
        type={type}
        required
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        className={`mt-1.5 ${inputClass(error)}`}
        {...rest}
      />
      <Messages id={id} hint={hint} error={error} />
    </div>
  );
}

export function PasswordField({
  id,
  name,
  label,
  autoComplete,
  hint,
  error,
}: Pick<FieldProps, "id" | "name" | "label" | "autoComplete" | "hint" | "error">) {
  const [shown, setShown] = useState(false);
  return (
    <div>
      <Label id={id}>{label}</Label>
      <div className="relative mt-1.5">
        <input
          id={id}
          name={name}
          type={shown ? "text" : "password"}
          required
          autoComplete={autoComplete}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(id, hint, error)}
          className={`${inputClass(error)} pr-14`}
        />
        <button
          type="button"
          onClick={() => setShown((s) => !s)}
          aria-pressed={shown}
          aria-label={shown ? "Hide password" : "Show password"}
          className="absolute right-1 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full transition-colors duration-200 hover:bg-soft-meadow"
        >
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="#130e30" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M1.5 10S4.5 4.5 10 4.5 18.5 10 18.5 10 15.5 15.5 10 15.5 1.5 10 1.5 10Z" />
            <circle cx="10" cy="10" r="2.4" />
            {shown && <path d="M3 17L17 3" />}
          </svg>
        </button>
      </div>
      <Messages id={id} hint={hint} error={error} />
    </div>
  );
}

export function SubmitButton({ pending, children, pendingLabel }: { pending: boolean; children: React.ReactNode; pendingLabel: string }) {
  return (
    <button
      type="submit"
      disabled={pending}
      className="min-h-12 w-full rounded-full bg-hi-yellow px-7 py-3 text-base font-medium text-deep-ink transition-[filter] duration-200 hover:brightness-95 disabled:cursor-wait disabled:opacity-70"
    >
      {pending ? pendingLabel : children}
    </button>
  );
}

export function FormMessage({ message, innerRef }: { message?: string; innerRef: React.Ref<HTMLDivElement> }) {
  if (!message) return null;
  return (
    <div ref={innerRef} tabIndex={-1} role="alert" className="flex gap-3 rounded-3xl border-2 border-deep-ink bg-white p-4 text-[15px] leading-[1.5]">
      <span aria-hidden="true" className="grid size-6 shrink-0 place-items-center rounded-full bg-hi-yellow text-[13px] font-semibold">
        !
      </span>
      <p>{message}</p>
    </div>
  );
}

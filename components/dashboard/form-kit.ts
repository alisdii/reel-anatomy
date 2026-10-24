"use client";

import { createElement, useActionState } from "react";

// Shared by the admin and settings forms. `message` overrides the default "Saved" note.
export type FormState = { ok?: boolean; error?: string; message?: string };
export type Action = (prev: FormState, formData: FormData) => Promise<FormState>;

export const input = "min-h-11 rounded-full border border-deep-ink/20 bg-white px-4 text-base";
export const button =
  "min-h-11 shrink-0 rounded-full bg-deep-ink px-4 text-[14px] font-medium text-white transition-colors duration-200 hover:bg-charcoal disabled:opacity-70";
export const outline =
  "min-h-11 shrink-0 rounded-full border border-deep-ink/25 bg-white px-4 text-[14px] font-medium transition-colors duration-200 hover:bg-deep-ink hover:text-white disabled:opacity-70";

export function Feedback({ state, pending }: { state: FormState; pending: boolean }) {
  const text = state.error ?? (state.ok && !pending ? state.message ?? "Saved" : "");
  return createElement("span", { "aria-live": "polite", className: `text-[13px] ${state.error ? "text-deep-ink" : "text-slate"}` }, text);
}

export function useForm(action: Action) {
  return useActionState<FormState, FormData>(action, {});
}

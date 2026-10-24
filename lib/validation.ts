import { z } from "zod";
import { toE164 } from "./phone";

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const name = (label: string) =>
  z
    .string()
    .trim()
    .min(1, `Enter your ${label}.`)
    .max(50, `${cap(label)} is too long.`)
    .regex(/^\p{L}[\p{L}\p{M}' .-]*$/u, `${cap(label)} can only contain letters, spaces, hyphens and apostrophes.`);

const email = z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address.").max(254, "That email is too long."));

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password."),
});

export const signupSchema = z
  .object({
    firstName: name("first name"),
    surname: name("surname"),
    age: z
      .string()
      .trim()
      .regex(/^\d{1,3}$/, "Enter your age as a number.")
      .transform(Number)
      .pipe(z.number().min(13, "You must be at least 13 to sign up.").max(120, "Enter a valid age.")),
    phoneCountry: z.string().trim(),
    phone: z.string().trim().min(1, "Enter your phone number.").max(30, "That phone number is too long."),
    email,
    password: z.string().min(8, "Use at least 8 characters.").max(72, "Use 72 characters or fewer."),
  })
  .superRefine((data, ctx) => {
    if (!data.phoneCountry) {
      ctx.addIssue({ code: "custom", path: ["phone"], message: "Choose your country code." });
    } else if (data.phone && !toE164(data.phoneCountry, data.phone)) {
      ctx.addIssue({ code: "custom", path: ["phone"], message: "Enter a valid phone number for the country you chose." });
    }
  })
  // Stored in international format, e.g. +447400123456
  .transform((data) => ({ ...data, phone: toE164(data.phoneCountry, data.phone) as string }));

// First message per field, for showing under each input.
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}

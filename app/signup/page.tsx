import type { Metadata } from "next";
import AuthShell from "@/components/auth/AuthShell";
import SignupForm from "@/components/auth/SignupForm";

export const metadata: Metadata = { title: "Sign up · Reel Anatomy" };

export default function SignupPage() {
  return (
    <AuthShell current="signup" eyebrow="Create an account" title="Sign up to break down reels" intro="It takes a minute. We'll email you a link to confirm your address.">
      <SignupForm />
    </AuthShell>
  );
}

import type { Metadata } from "next";
import AuthShell from "@/components/auth/AuthShell";
import LoginForm from "@/components/auth/LoginForm";
import { safeNext } from "@/lib/auth";

export const metadata: Metadata = { title: "Log in · Reel Anatomy" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; notice?: string }> }) {
  const { next, notice } = await searchParams;
  return (
    <AuthShell current="login" eyebrow="Welcome back" title="Log in to Reel Anatomy" intro="Use the email and password you signed up with.">
      <LoginForm next={safeNext(next)} notice={notice} />
    </AuthShell>
  );
}

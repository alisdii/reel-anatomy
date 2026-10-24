import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Shield } from "lucide-react";
import AdminLoginForm from "@/components/admin/AdminLoginForm";
import { LogoMark } from "@/components/site/Logo";
import { getCurrentUser, isAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Admin sign in", robots: { index: false, follow: false } };

// Standalone on purpose: no site header or footer, so nothing links here from the main website.
export default async function AdminLoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const me = await getCurrentUser();
  if (me && isAdmin(me.role)) redirect("/admin");
  const { next } = await searchParams;
  return (
    <div className="meadow grid min-h-dvh place-items-center px-4 py-12">
      <main id="main" className="w-full max-w-md">
        <div className="flex items-center gap-2.5">
          <LogoMark size={32} />
          <span className="font-hedvig text-[22px] leading-none">reel anatomy</span>
        </div>
        <div className="mt-8 rounded-3xl border border-deep-ink/10 bg-white p-6 shadow-[0_1px_2px_rgba(19,14,48,0.04)] sm:p-8">
          <p className="flex items-center gap-2 text-[12px] font-medium uppercase tracking-[-0.02em] text-slate">
            <Shield className="size-4" aria-hidden />
            Admin
          </p>
          <h1 className="mt-2 font-hedvig text-[32px] leading-[1.1] tracking-[-0.01em]">Sign in to the admin panel</h1>
          <p className="mt-2 text-[15px] text-slate">For admins only. Regular accounts can&apos;t sign in here.</p>
          <div className="mt-6">
            <AdminLoginForm next={next ?? "/admin"} />
          </div>
        </div>
      </main>
    </div>
  );
}

import type { Metadata } from "next";
import { redirect } from "next/navigation";
import AppShell, { type NavSection } from "@/components/dashboard/AppShell";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Settings", robots: { index: false, follow: false } };

export default async function SettingsLayout({ children }: { children: React.ReactNode }) {
  const me = await getCurrentUser();
  if (!me) redirect("/login?next=/settings");
  const sections: NavSection[] = [
    {
      title: "Settings",
      items: [
        { href: "/settings", label: "Profile", icon: "profile", exact: true },
        { href: "/settings/security", label: "Security", icon: "security" },
        { href: "/settings/history", label: "Credits & history", icon: "history" },
      ],
    },
    {
      title: "App",
      items: [
        { href: "/app", label: "Open the tool", icon: "tool" },
      ],
    },
  ];
  return (
    <AppShell viewer={{ name: me.firstName || me.email, email: me.email, role: me.role }} homeHref="/app" sections={sections}>
      {children}
    </AppShell>
  );
}

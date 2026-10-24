import type { Metadata } from "next";
import AppShell from "@/components/dashboard/AppShell";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const me = await requireAdmin();
  return (
    <AppShell
      viewer={{ name: me.firstName || me.email, email: me.email, role: me.role }}
      homeHref="/admin"
      searchHref="/admin/users"
      sections={[
        {
          title: "Admin",
          items: [
            { href: "/admin", label: "Overview", icon: "overview", exact: true },
            { href: "/admin/users", label: "Users", icon: "users" },
          ],
        },
        {
          title: "You",
          items: [
            { href: "/app", label: "Open the tool", icon: "tool" },
            { href: "/settings", label: "Settings", icon: "profile" },
          ],
        },
      ]}
    >
      {children}
    </AppShell>
  );
}

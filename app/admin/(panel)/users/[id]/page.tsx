import { notFound } from "next/navigation";
import UserDetailView from "@/components/admin/UserDetailView";
import { getContact } from "@/lib/admin";
import { CRM_STATUSES } from "@/lib/admin-filters";
import { requireAdmin } from "@/lib/auth";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function AdminUserPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireAdmin();
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const contact = await getContact(id);
  if (!contact) notFound();
  return <UserDetailView {...contact} statuses={CRM_STATUSES} basePath="/admin" viewer={{ id: me.id, role: me.role }} />;
}

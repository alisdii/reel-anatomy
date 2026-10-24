import ReelAnatomy from "@/components/ReelAnatomy";
import SiteFooter from "@/components/site/SiteFooter";
import SiteNav from "@/components/site/SiteNav";
import { getCurrentUser } from "@/lib/auth";
import { getUsage } from "@/lib/usage";

export default async function AppPage() {
  const user = await getCurrentUser();
  // If usage can't be read the API routes refuse the request anyway, with a clear message.
  const usage = user ? await getUsage(user).catch(() => null) : null;
  return (
    <div className="meadow min-h-dvh overflow-x-clip">
      <SiteNav current="app" />
      <main id="main">
        <ReelAnatomy initialUsage={usage} restricted={Boolean(user?.suspended)} />
      </main>
      <SiteFooter />
    </div>
  );
}

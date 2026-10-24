import ReelAnatomy from "@/components/ReelAnatomy";
import SiteFooter from "@/components/site/SiteFooter";
import SiteNav from "@/components/site/SiteNav";

export default function AppPage() {
  return (
    <div className="meadow min-h-dvh overflow-x-clip">
      <SiteNav current="app" />
      <main id="main">
        <ReelAnatomy />
      </main>
      <SiteFooter />
    </div>
  );
}

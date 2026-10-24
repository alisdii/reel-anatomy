import SiteFooter from "@/components/site/SiteFooter";
import SiteNav from "@/components/site/SiteNav";

export default function AuthShell({
  current,
  eyebrow,
  title,
  intro,
  children,
}: {
  current: "login" | "signup";
  eyebrow: string;
  title: string;
  intro: string;
  children: React.ReactNode;
}) {
  return (
    <div className="meadow min-h-dvh overflow-x-clip">
      <SiteNav current={current} />
      <main id="main" className="mx-auto max-w-[1200px] px-4 py-12 sm:px-8 lg:py-16">
        <div className="mx-auto max-w-xl">
          <p className="text-[12px] font-medium uppercase tracking-[-0.02em] text-slate">{eyebrow}</p>
          <h1 className="mt-3 text-balance font-hedvig text-[clamp(2.25rem,6vw,3rem)] leading-[1.05] tracking-[-0.01em]">{title}</h1>
          <p className="mt-3 text-[18px] leading-[1.5] text-slate">{intro}</p>
          <div className="mt-8 rounded-3xl bg-soft-meadow p-6 sm:p-8">{children}</div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

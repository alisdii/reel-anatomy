// Small building blocks for the admin area: cards, badges, avatars, progress bars and formatting.
import type { LucideIcon } from "lucide-react";

export const day = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

export const when = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

export function ago(iso: string, now = Date.now()) {
  const mins = Math.round((now - new Date(iso).getTime()) / 60_000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  return days < 30 ? `${days} d ago` : day(iso);
}

export function hostOf(url: string) {
  try {
    const u = new URL(url);
    return u.hostname.replace(/^www\./, "") + u.pathname.replace(/\/$/, "");
  } catch {
    return url;
  }
}

export function Card({ className = "", children, ...props }: React.HTMLAttributes<HTMLElement>) {
  return (
    <section className={`rounded-2xl border border-deep-ink/10 bg-white shadow-[0_1px_2px_rgba(19,14,48,0.04)] ${className}`} {...props}>
      {children}
    </section>
  );
}

export function CardHeader({ title, description, id, action }: { title: string; description?: string; id?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 p-5 pb-0 sm:p-6 sm:pb-0">
      <div className="min-w-0">
        <h2 id={id} className="text-[17px] font-semibold leading-tight">
          {title}
        </h2>
        {description && <p className="mt-1 text-[14px] text-slate">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function CardBody({ className = "", children }: { className?: string; children: React.ReactNode }) {
  return <div className={`p-5 sm:p-6 ${className}`}>{children}</div>;
}

export function StatCard({ label, value, hint, icon: Icon, children }: { label: string; value: React.ReactNode; hint: string; icon: LucideIcon; children?: React.ReactNode }) {
  return (
    <Card>
      <div className="flex items-center justify-between p-5 pb-2">
        <h2 className="text-[14px] font-medium">{label}</h2>
        <Icon aria-hidden className="size-5 text-slate" />
      </div>
      <div className="px-5 pb-5">
        <p className="text-[28px] font-semibold leading-tight tabular-nums">{value}</p>
        {children}
        <p className="mt-1 text-[13px] text-slate">{hint}</p>
      </div>
    </Card>
  );
}

const BADGE = {
  solid: "bg-deep-ink text-white",
  yellow: "bg-hi-yellow text-deep-ink",
  outline: "border border-deep-ink/30 text-deep-ink",
  strong: "border-2 border-deep-ink text-deep-ink",
} as const;

export function Badge({ tone = "outline", children }: { tone?: keyof typeof BADGE; children: React.ReactNode }) {
  return <span className={`inline-flex w-fit items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${BADGE[tone]}`}>{children}</span>;
}

export function StatusBadge({ ok }: { ok: boolean }) {
  return <Badge tone={ok ? "yellow" : "outline"}>{ok ? "Done" : "Failed"}</Badge>;
}

// One badge that sums up the account: restricted wins, then role, then credit state.
export function AccountBadge({ role, suspended, used, limit }: { role: string; suspended: boolean; used: number; limit: number | null }) {
  if (suspended) return <Badge tone="strong">Restricted</Badge>;
  if (role !== "user") return <Badge tone="solid">{role === "owner" ? "Owner" : "Admin"}</Badge>;
  if (limit !== null && used >= limit) return <Badge tone="yellow">Out of credits</Badge>;
  return <Badge>Active</Badge>;
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");
}

export function Avatar({ name, size = "md" }: { name: string; size?: "sm" | "md" | "lg" }) {
  const cls = { sm: "size-8 text-[12px]", md: "size-10 text-[14px]", lg: "size-16 text-[22px]" }[size];
  return (
    <span aria-hidden className={`grid shrink-0 place-items-center rounded-full bg-soft-meadow font-semibold ${cls}`}>
      {initials(name)}
    </span>
  );
}

export function Progress({ value, max, label, tone = "ink" }: { value: number; max: number; label: string; tone?: "ink" | "yellow" }) {
  const pct = max ? Math.min(100, (value / max) * 100) : 0;
  return (
    <span
      role="progressbar"
      aria-label={label}
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={max}
      className="block h-2 w-full overflow-hidden rounded-full bg-deep-ink/10"
    >
      <span
        className={`block h-full rounded-full ${tone === "yellow" ? "bg-hi-yellow ring-1 ring-inset ring-deep-ink" : "bg-deep-ink"}`}
        style={{ width: `${pct}%` }}
      />
    </span>
  );
}

export function PageHeading({ title, description, action }: { title: string; description?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="font-hedvig text-[32px] leading-[1.1] tracking-[-0.01em]">{title}</h1>
        {description && <p className="mt-1 text-[15px] text-slate">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function LoadError({ message }: { message: string }) {
  return (
    <p role="alert" className="max-w-3xl rounded-2xl border-2 border-deep-ink bg-white p-5 text-base">
      {message}
    </p>
  );
}

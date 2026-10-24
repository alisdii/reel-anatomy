import Link from "next/link";
import { ArrowLeft, Mail, Phone } from "lucide-react";
import { Dissection } from "@/components/ReelAnatomy";
import type { AdminUserRow, CrmStatus, Note, UsageEvent } from "@/lib/admin";
import type { Role } from "@/lib/auth";
import AccountActions from "./AccountActions";
import { DeleteNoteButton, LimitForm, NoteForm, StatusForm, TagsForm } from "./Forms";
import { AccountBadge, Avatar, Card, CardBody, CardHeader, day, hostOf, Progress, StatusBadge, when } from "./ui";


export default function UserDetailView({
  user,
  lastSignIn,
  events,
  notes,
  statuses,
  basePath,
  viewer,
}: {
  user: AdminUserRow;
  lastSignIn: string | null;
  events: UsageEvent[];
  notes: Note[];
  statuses: readonly CrmStatus[];
  basePath: string;
  viewer: { id: string; role: Role };
}) {
  const details = [
    { label: "Age", value: user.age },
    { label: "Role", value: <span className="capitalize">{user.role}</span> },
    { label: "Joined", value: day(user.joined) },
    { label: "Last signed in", value: lastSignIn ? when(lastSignIn) : "Never" },
    { label: "Last breakdown", value: user.lastUse ? when(user.lastUse) : "Never" },
  ];

  return (
    <>
      <Link href={`${basePath}/users`} className="inline-flex min-h-11 w-fit items-center gap-2 text-[14px] font-medium text-slate hover:text-deep-ink">
        <ArrowLeft className="size-4" aria-hidden />
        All users
      </Link>

      <Card>
        <div className="flex flex-wrap items-center gap-5 p-5 sm:p-6">
          <Avatar name={user.name} size="lg" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-hedvig text-[32px] leading-[1.1] tracking-[-0.01em]">{user.name}</h1>
              <AccountBadge role={user.role} suspended={user.suspended} used={user.used} limit={user.limit} />
            </div>
            <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-[14px]">
              <a href={`mailto:${user.email}`} className="inline-flex min-h-8 items-center gap-1.5 break-all underline-offset-4 hover:underline">
                <Mail className="size-4 shrink-0 text-slate" aria-hidden />
                {user.email}
              </a>
              <a href={`tel:${user.phone}`} className="inline-flex min-h-8 items-center gap-1.5 underline-offset-4 hover:underline">
                <Phone className="size-4 shrink-0 text-slate" aria-hidden />
                {user.phone}
              </a>
            </div>
          </div>
        </div>
        <dl className="grid gap-x-6 gap-y-3 border-t border-deep-ink/10 p-5 text-[14px] sm:grid-cols-3 sm:p-6 xl:grid-cols-5">
          {details.map((d) => (
            <div key={d.label} className="min-w-0">
              <dt className="text-[12px] text-slate">{d.label}</dt>
              <dd className="mt-0.5 font-medium">{d.value}</dd>
            </div>
          ))}
        </dl>
        {user.suspended && (
          <p role="status" className="border-t border-deep-ink/10 bg-deep-ink px-6 py-3 text-[14px] text-white">
            Restricted: they can log in and see their history, but can&apos;t run new breakdowns.
          </p>
        )}
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card aria-labelledby="usage-title">
          <CardHeader id="usage-title" title="Usage" description={`${user.failed} failed attempt${user.failed === 1 ? "" : "s"} (free)`} />
          <CardBody>
            <p className="text-[32px] font-semibold leading-none tabular-nums">
              {user.used}
              <span className="text-[17px] font-normal text-slate">{user.limit !== null ? ` / ${user.limit} credits` : " credits · unlimited"}</span>
            </p>
            {user.limit !== null && (
              <div className="mt-3">
                <Progress value={user.used} max={user.limit} label={`${user.used} of ${user.limit} credits`} tone={user.used >= user.limit ? "yellow" : "ink"} />
              </div>
            )}
            {user.role === "user" && (
              <div className="mt-5">
                <p className="mb-2 text-[13px] font-medium">Credit limit (blank = unlimited)</p>
                <LimitForm userId={user.id} email={user.email} limit={user.limit} />
              </div>
            )}
          </CardBody>
        </Card>

        <Card aria-labelledby="account-title">
          <CardHeader id="account-title" title="Account" description="Role, access and deletion" />
          <CardBody>
            <AccountActions userId={user.id} email={user.email} role={user.role} suspended={user.suspended} viewer={viewer} />
          </CardBody>
        </Card>

        <Card aria-labelledby="crm-title">
          <CardHeader id="crm-title" title="Pipeline" description="Where they are, and how you tag them" />
          <CardBody>
            <StatusForm userId={user.id} status={user.status} statuses={statuses} />
            <p className="mb-2 mt-5 text-[13px] font-medium">Tags (comma separated)</p>
            <TagsForm userId={user.id} tags={user.tags} />
          </CardBody>
        </Card>
      </div>

      {/* What they asked for and what they got */}
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
      <Card aria-labelledby="reels-title">
        <CardHeader id="reels-title" title={`Content and responses (${events.length})`} description="Every reel they submitted and exactly what they got back. Click one to open it." />
        <CardBody>
        {events.length ? (
          <ul className="grid gap-3">
            {events.map((e) => (
              <li key={e.id} id={`reel-${e.id}`} className="scroll-mt-6">
                <details className="rounded-2xl border border-deep-ink/10 open:bg-canvas">
                  <summary className="grid min-h-16 cursor-pointer gap-1 rounded-2xl px-4 py-3.5 hover:bg-soft-meadow/60 sm:grid-cols-[8.5rem_minmax(0,1fr)_auto] sm:items-center sm:gap-4">
                    <span className="text-[14px] text-slate">{when(e.at)}</span>
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{hostOf(e.url)}</span>
                      <span className="block truncate text-[14px] text-slate">
                        {e.breakdown
                          ? `“${e.breakdown.segments.find((s) => s.kind === "hook")?.text ?? e.breakdown.segments[0].text}”`
                          : e.error ?? "No result"}
                      </span>
                    </span>
                    <StatusBadge ok={e.status === "ok"} />
                  </summary>
                  <div className="min-w-0 px-4 pb-5">
                    {e.breakdown ? (
                      <Dissection
                        result={{
                          url: e.url,
                          transcript: e.transcript ?? "",
                          lang: e.lang ?? "unknown",
                          at: e.at,
                          breakdown: e.breakdown,
                          model: e.model ?? undefined,
                        }}
                      />
                    ) : (
                      <div className="rounded-2xl border-2 border-deep-ink bg-white p-5">
                        <p className="font-medium">They got this error:</p>
                        <p className="mt-1 text-slate">{e.error ?? "Unknown error"}</p>
                        <a href={e.url} target="_blank" rel="noreferrer" className="mt-3 inline-flex min-h-11 items-center font-medium underline underline-offset-4">
                          Open the reel
                        </a>
                        {e.transcript && (
                          <details className="mt-2">
                            <summary className="min-h-11 cursor-pointer py-2 text-[15px] font-medium">Transcript</summary>
                            <p className="whitespace-pre-wrap text-[15px] leading-[1.7] text-slate">{e.transcript}</p>
                          </details>
                        )}
                      </div>
                    )}
                  </div>
                </details>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-[15px] text-slate">No reels yet.</p>
        )}
        </CardBody>
      </Card>

      <Card aria-labelledby="notes-title" className="xl:self-start">
        <CardHeader id="notes-title" title="Notes" description="Private: only admins see these" />
        <CardBody>
          <NoteForm userId={user.id} />
          {notes.length > 0 && (
            <ul className="mt-4 divide-y divide-deep-ink/10">
              {notes.map((n) => (
                <li key={n.id} className="py-3">
                  <p className="whitespace-pre-wrap text-[14px] leading-[1.5]">{n.body}</p>
                  <div className="mt-1 flex items-center justify-between gap-2 text-[12px] text-slate">
                    <span>
                      {n.author} · {when(n.at)}
                    </span>
                    <DeleteNoteButton userId={user.id} noteId={n.id} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardBody>
      </Card>
      </div>
    </>
  );
}

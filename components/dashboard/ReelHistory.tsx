import { Dissection } from "@/components/ReelAnatomy";
import type { UsageEvent } from "@/lib/usage-events";
import { hostOf, StatusBadge, when } from "./ui";

// Every reel someone submitted and exactly what they got back. Used by the admin user page and the user's own history.
export default function ReelHistory({ events, who }: { events: UsageEvent[]; who: "They" | "You" }) {
  return events.length ? (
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
                  <p className="font-medium">{who} got this error:</p>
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
  );
}

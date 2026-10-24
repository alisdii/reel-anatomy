"use client";

import { useEffect, useState, type CSSProperties, type FormEvent } from "react";
import type { Breakdown, SegmentKind } from "@/lib/breakdown";
import type { Usage } from "@/lib/usage";

type Stage = "idle" | "transcribing" | "analyzing" | "done" | "error";

export type Result = {
  id?: string;
  url: string;
  transcript: string;
  lang: string;
  at: string;
  breakdown?: Breakdown;
  model?: string;
};

// History used to live in the browser; it now lives in the account. The old copy is removed so it can't leak to other people.
const LEGACY_HISTORY_KEY = "reel-anatomy:history";

const KINDS: { kind: SegmentKind; label: string }[] = [
  { kind: "hook", label: "Hook" },
  { kind: "rehook", label: "Re-hook" },
  { kind: "body", label: "Body" },
  { kind: "cta", label: "CTA" },
  { kind: "other", label: "Other" },
];
const KIND_LABEL = Object.fromEntries(KINDS.map((k) => [k.kind, k.label])) as Record<SegmentKind, string>;

async function post<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401) {
    // Session expired: send them to log in, then back here.
    window.location.assign("/login");
    throw new Error(data.error || "Please log in to use this.");
  }
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data as T;
}

type HistoryItem = Required<Pick<Result, "id" | "url" | "lang" | "transcript" | "breakdown">> & { model: string | null; at: string };

function fromHistory(h: HistoryItem): Result {
  return { id: h.id, url: h.url, lang: h.lang, transcript: h.transcript, breakdown: h.breakdown, model: h.model ?? undefined, at: h.at };
}

function toMarkdown(r: Result): string {
  const b = r.breakdown!;
  const lines = [`# Reel breakdown`, ``, `Source: ${r.url}`, ``];
  b.segments.forEach((s, i) => {
    lines.push(`## ${String(i + 1).padStart(2, "0")} · ${KIND_LABEL[s.kind]}: ${s.label}`, ``, `> ${s.text}`, ``, `_${s.purpose}_`, ``);
  });
  lines.push(
    `## Hook: ${b.hook_analysis.type}`, b.hook_analysis.why_it_works, ``,
    `## CTA: ${b.cta_analysis.type}`, b.cta_analysis.why_it_works, ``,
    `## Formula`, b.structure, ``,
    `## Tone & pacing`, b.tone_pacing, ``,
    `## Why it works`, b.strengths, ``,
    `## Template`, "```", b.template, "```"
  );
  return lines.join("\n");
}

function hostOf(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

const delay = (s: number) => ({ "--delay": `${s}s` }) as CSSProperties;

export default function ReelAnatomy({ initialUsage, restricted }: { initialUsage: Usage | null; restricted: boolean }) {
  const [url, setUrl] = useState("");
  const [stage, setStage] = useState<Stage>("idle");
  const [error, setError] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [history, setHistory] = useState<Result[]>([]);
  const [historyError, setHistoryError] = useState("");
  const [saveWarning, setSaveWarning] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [usage, setUsage] = useState(initialUsage);

  async function refreshHistory() {
    try {
      const res = await fetch("/api/history", { cache: "no-store" });
      if (res.status === 401) return; // the proxy sends logged-out visitors to /login
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Couldn't load your history.");
      setHistory((data.items as HistoryItem[]).map(fromHistory));
      setHistoryError("");
    } catch (err) {
      setHistoryError((err as Error).message);
    }
  }

  useEffect(() => {
    try {
      localStorage.removeItem(LEGACY_HISTORY_KEY);
    } catch {
      // storage unavailable; nothing to clean up
    }
    refreshHistory();
  }, []);

  useEffect(() => {
    if (!confirmDeleteId) return;
    const t = setTimeout(() => setConfirmDeleteId(null), 4000);
    return () => clearTimeout(t);
  }, [confirmDeleteId]);

  async function deleteEntry(id: string) {
    setConfirmDeleteId(null);
    const before = history;
    setHistory((h) => h.filter((x) => x.id !== id));
    try {
      const res = await fetch(`/api/history?id=${encodeURIComponent(id)}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
    } catch {
      setHistory(before);
      setHistoryError("Couldn't delete that entry. Try again.");
    }
  }

  const busy = stage === "transcribing" || stage === "analyzing";
  const remaining = usage && usage.limit !== null ? Math.max(0, usage.limit - usage.used) : null;
  const outOfUses = remaining === 0 || restricted;

  async function analyze(base: Result) {
    setStage("analyzing");
    setError("");
    try {
      const { breakdown, model, history: saved, usage: next } = await post<{
        breakdown: Breakdown;
        model: string;
        history: "saved" | "failed" | "off";
        usage: Usage | null;
      }>(
        "/api/breakdown",
        { transcript: base.transcript, url: base.url, lang: base.lang }
      );
      const full = { ...base, breakdown, model };
      setResult(full);
      setStage("done");
      setSaveWarning(saved === "failed");
      if (next) setUsage(next);
      if (saved === "saved") refreshHistory();
    } catch (err) {
      setError((err as Error).message);
      setStage("error");
    }
  }

  async function dissect(e: FormEvent) {
    e.preventDefault();
    if (!url.trim() || busy || outOfUses) return;
    setError("");
    setSaveWarning(false);
    setResult(null);
    setStage("transcribing");
    try {
      const t = await post<{ text: string; lang: string }>("/api/transcript", { url });
      const base: Result = { url: url.trim(), transcript: t.text, lang: t.lang, at: new Date().toISOString() };
      setResult(base);
      await analyze(base);
    } catch (err) {
      setError((err as Error).message);
      setStage("error");
    }
  }

  function openFromHistory(item: Result) {
    setUrl(item.url);
    setResult(item);
    setError("");
    setStage("done");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div className="mx-auto max-w-[1200px] px-4 pb-8 pt-12 sm:px-8 lg:pt-16">
      <header className="max-w-3xl">
        <p className="text-[12px] font-medium uppercase tracking-[-0.02em] text-slate">The tool</p>
        <h1 className="mt-3 text-balance font-hedvig text-[clamp(2.5rem,6.5vw,4rem)] leading-[1.04] tracking-[-0.01em]">
          Paste a reel. See how it&apos;s built.
        </h1>
        <p className="mt-5 max-w-[34rem] text-[18px] leading-[1.5] text-slate">
          Get the script pulled apart into hook, body and call to action, each part quoted and explained.
        </p>
      </header>

      {/* Input */}
      <form onSubmit={dissect} className="mt-8 max-w-3xl">
        <label htmlFor="reel-url" className="text-[14px] font-medium">
          Reel or video link
        </label>
        <div className="mt-2 flex flex-col gap-3 sm:flex-row">
          <input
            id="reel-url"
            type="url"
            required
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            disabled={busy}
            placeholder="https://www.instagram.com/reel/…"
            className="min-h-12 w-full flex-1 rounded-full border border-black bg-white px-5 py-3 text-base text-deep-ink placeholder:text-slate disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={busy || outOfUses}
            className={`min-h-12 shrink-0 rounded-full bg-hi-yellow px-7 py-3 text-base font-medium text-deep-ink transition-[filter] duration-200 hover:brightness-95 disabled:opacity-70 ${
              busy ? "disabled:cursor-wait" : "disabled:cursor-not-allowed"
            }`}
          >
            {busy ? "Working…" : "Break it down"}
          </button>
        </div>
        <p className="mt-3 text-[14px] text-slate">
          Public Instagram, TikTok, YouTube, X and Facebook links work. Only spoken words are analyzed.
        </p>
        {restricted ? (
          <p role="status" className="mt-3 inline-flex min-h-9 items-center rounded-full bg-deep-ink px-4 py-1.5 text-[14px] font-medium text-white">
            Your account is restricted, so you can&apos;t run new breakdowns. Your history is still here.
          </p>
        ) : remaining !== null && usage?.limit != null && (
          <p
            role="status"
            className={`mt-3 inline-flex min-h-9 items-center gap-2 rounded-full px-4 py-1.5 text-[14px] font-medium ${
              outOfUses ? "bg-deep-ink text-white" : "bg-soft-meadow"
            }`}
          >
            {outOfUses
              ? `You've used all ${usage.limit} of your breakdowns. Ask an admin if you need more.`
              : `${remaining} of ${usage.limit} breakdown${usage.limit === 1 ? "" : "s"} left`}
          </p>
        )}
      </form>

      {/* Progress */}
      {busy && (
        <ol aria-live="polite" className="mt-8 grid max-w-3xl gap-3 sm:grid-cols-2">
          <Step n="01" label="Getting the transcript" state={stage === "transcribing" ? "active" : "done"} />
          <Step n="02" label="Breaking down the script" state={stage === "analyzing" ? "active" : "waiting"} />
        </ol>
      )}

      {/* Error */}
      {stage === "error" && (
        <div role="alert" className="rise mt-8 flex max-w-3xl gap-4 rounded-3xl border-2 border-deep-ink bg-white p-5 sm:p-6">
          <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-hi-yellow font-semibold">
            !
          </span>
          <div>
            <h2 className="font-hedvig text-[22px] leading-[1.25]">That didn&apos;t work</h2>
            <p className="mt-1 text-base leading-[1.5] text-slate">{error}</p>
            {result && !result.breakdown && (
              <>
                <p className="mt-3 text-[14px] text-slate">Your transcript is saved, so you don&apos;t need to fetch it again.</p>
                <button
                  onClick={() => analyze(result)}
                  className="mt-3 min-h-11 rounded-full bg-deep-ink px-5 py-2 text-[15px] font-medium text-white transition-colors duration-200 hover:bg-charcoal"
                >
                  Retry the analysis
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {result?.breakdown ? (
        <Dissection result={result} />
      ) : (
        result &&
        stage === "error" && (
          <details className="mt-6 max-w-3xl rounded-3xl bg-soft-meadow p-5">
            <summary className="min-h-11 cursor-pointer py-2 text-[15px] font-medium">Raw transcript</summary>
            <p className="mt-2 whitespace-pre-wrap text-base leading-[1.7]">{result.transcript}</p>
          </details>
        )
      )}

      {/* Save notice */}
      {saveWarning && (
        <p role="status" className="mt-6 max-w-3xl rounded-3xl bg-soft-meadow p-4 text-[15px] leading-[1.5]">
          This breakdown wasn&apos;t saved to your history, but you can still read and copy it here.
        </p>
      )}

      {/* History */}
      {(history.length > 0 || historyError) && (
        <section className="mt-20" aria-labelledby="history-title">
          <h2 id="history-title" className="font-hedvig text-[clamp(1.75rem,4vw,2rem)] leading-[1.15] tracking-[-0.01em]">
            Recent breakdowns
          </h2>
          <p className="mt-1 text-[14px] text-slate">Saved to your account, so they follow you to any device.</p>
          {historyError && (
            <p role="alert" className="mt-3 rounded-3xl bg-soft-meadow p-4 text-[15px] leading-[1.5]">
              {historyError}{" "}
              <button onClick={refreshHistory} className="font-medium underline underline-offset-4">
                Try again
              </button>
            </p>
          )}
          <ul className="mt-4 divide-y divide-deep-ink/15 border-y border-deep-ink/15">
            {history.map((h) => (
              <li key={h.id ?? h.url + h.at} className="flex items-center gap-1">
                <button
                  onClick={() => openFromHistory(h)}
                  className="group grid min-h-16 min-w-0 flex-1 gap-1 rounded-2xl px-3 py-3 text-left transition-colors duration-200 hover:bg-soft-meadow sm:grid-cols-[10rem_1fr_auto] sm:items-center sm:gap-4"
                >
                  <span className="text-[14px] text-slate">
                    {new Date(h.at).toLocaleDateString(undefined, { month: "short", day: "numeric" })} · {hostOf(h.url)}
                  </span>
                  <span className="truncate text-base font-medium">
                    “{h.breakdown?.segments.find((s) => s.kind === "hook")?.text ?? h.transcript.slice(0, 80)}”
                  </span>
                  <span className="hidden text-[14px] font-medium sm:inline">Open →</span>
                </button>
                {h.id &&
                  (confirmDeleteId === h.id ? (
                    <button
                      onClick={() => deleteEntry(h.id!)}
                      className="min-h-11 shrink-0 rounded-full bg-deep-ink px-4 text-[14px] font-medium text-white transition-colors duration-200 hover:bg-charcoal"
                    >
                      Confirm delete
                    </button>
                  ) : (
                    <button
                      onClick={() => setConfirmDeleteId(h.id!)}
                      aria-label={`Delete the breakdown from ${hostOf(h.url)}, ${new Date(h.at).toLocaleDateString(undefined, { month: "short", day: "numeric" })}`}
                      className="grid size-11 shrink-0 place-items-center rounded-full transition-colors duration-200 hover:bg-soft-meadow"
                    >
                      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="#130e30" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M3 5h12M7 5V3.5h4V5M5 5l.7 9.5h6.6L13 5M7.5 8v4.5M10.5 8v4.5" />
                      </svg>
                    </button>
                  ))}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function Step({ n, label, state }: { n: string; label: string; state: "active" | "done" | "waiting" }) {
  return (
    <li
      className={`flex min-h-14 items-center gap-3 rounded-full px-5 py-3 text-base ${
        state === "active" ? "border border-deep-ink bg-white" : "bg-soft-meadow text-slate"
      }`}
    >
      <span className="text-[14px]">{n}</span>
      <span>{label}</span>
      <span className="ml-auto" aria-hidden="true">
        {state === "active" && (
          <span className="block size-3 rounded-full border border-deep-ink bg-hi-yellow motion-safe:animate-pulse" />
        )}
        {state === "done" && (
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M3 8.5l3.2 3L13 4.5" stroke="#130e30" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </span>
      <span className="sr-only">{state === "active" ? "in progress" : state === "done" ? "done" : "waiting"}</span>
    </li>
  );
}

export function Dissection({ result }: { result: Result }) {
  const b = result.breakdown!;
  const total = b.segments.reduce((n, s) => n + s.text.length, 0) || 1;
  const compositionSummary = b.segments
    .map((s) => `${s.label} ${Math.round((s.text.length / total) * 100)}%`)
    .join(", ");

  return (
    <section className="mt-14" aria-labelledby="result-title">
      <h2 id="result-title" className="sr-only">
        Script breakdown
      </h2>

      {/* Meta row */}
      <div className="rise flex flex-wrap items-center gap-x-4 gap-y-2 text-[14px] text-slate">
        <a
          href={result.url}
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-11 max-w-[18rem] items-center truncate font-medium text-deep-ink underline underline-offset-4"
        >
          {hostOf(result.url)}
        </a>
        <span>Language: {result.lang}</span>
        {result.model && <span className="break-all">Model: {result.model}</span>}
        <span className="flex flex-wrap gap-2 sm:ml-auto">
          <CopyButton text={toMarkdown(result)} label="Copy as Markdown" />
          <CopyButton text={result.transcript} label="Copy transcript" />
        </span>
      </div>

      {/* Composition bar + legend */}
      <div className="rise mt-5" style={delay(0.05)}>
        <p className="mb-2 text-[12px] font-medium uppercase tracking-[-0.02em] text-slate">Script composition</p>
        <div
          role="img"
          aria-label={`Script composition: ${compositionSummary}`}
          className="flex h-10 overflow-hidden rounded-full border border-deep-ink/30"
        >
          {b.segments.map((s, i) => (
            <div
              key={i}
              title={`${KIND_LABEL[s.kind]}: ${s.label}`}
              className={`k-${s.kind} flex min-w-2 items-center overflow-hidden px-3 text-[12px] font-medium`}
              style={{ width: `${(s.text.length / total) * 100}%` }}
            >
              <span className="hidden truncate sm:inline">{s.text.length / total > 0.1 ? s.label : ""}</span>
            </div>
          ))}
        </div>
        <ul className="mt-3 flex flex-wrap gap-2" aria-label="Legend">
          {KINDS.filter((k) => b.segments.some((s) => s.kind === k.kind)).map((k) => (
            <li key={k.kind} className={`k-${k.kind} rounded-full px-3 py-1 text-[12px] font-medium`}>
              {k.label}
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        {/* The marked-up script */}
        <article className="rounded-3xl bg-soft-meadow p-6 sm:p-8">
          <h3 className="font-hedvig text-[28px] leading-[1.15] tracking-[-0.01em]">The script, marked up</h3>
          <ol className="mt-6">
            {b.segments.map((s, i) => (
              <li
                key={i}
                className="rise grid gap-3 border-t border-deep-ink/15 py-6 first:border-t-0 first:pt-2 last:pb-0 sm:grid-cols-[9rem_1fr] sm:gap-6"
                style={delay(0.12 + i * 0.1)}
              >
                <div>
                  <span className={`k-${s.kind} inline-block rounded-full px-3 py-1 text-[12px] font-medium uppercase tracking-[-0.02em]`}>
                    {String(i + 1).padStart(2, "0")} · {KIND_LABEL[s.kind]}
                  </span>
                  <p className="mt-2 text-[14px] font-medium leading-[1.4]">{s.label}</p>
                </div>
                <div>
                  <p className="text-[17px] leading-[1.9]">
                    <span className={`hl hl-${s.kind}`} style={delay(0.25 + i * 0.1)}>
                      {s.text}
                    </span>
                  </p>
                  <p className="mt-2 text-[15px] leading-[1.5] text-slate">{s.purpose}</p>
                </div>
              </li>
            ))}
          </ol>
        </article>

        {/* Notes */}
        <aside className="flex flex-col gap-4 lg:sticky lg:top-6 lg:self-start" aria-label="Analysis notes">
          <Note title="Hook" tag={b.hook_analysis.type} kind="hook" delay={0.15}>
            {b.hook_analysis.why_it_works}
          </Note>
          <Note title="Call to action" tag={b.cta_analysis.type} kind="cta" delay={0.2}>
            {b.cta_analysis.why_it_works}
          </Note>
          <Note title="Formula" delay={0.25}>
            <ol className="flex flex-wrap items-center gap-1.5 text-[13px]">
              {b.structure.split(/\s*(?:→|->|>)\s*/).filter(Boolean).map((part, i, arr) => (
                <li key={i} className="flex items-center gap-1.5">
                  <span className="rounded-full border border-deep-ink px-3 py-1">{part}</span>
                  {i < arr.length - 1 && <span aria-hidden="true">→</span>}
                </li>
              ))}
            </ol>
          </Note>
          <Note title="Tone and pacing" delay={0.3}>{b.tone_pacing}</Note>
          <Note title="Why it works" delay={0.35}>{b.strengths}</Note>
          {b.transcript_notes && (
            <Note title="Transcript fixes" delay={0.4}>
              <span className="text-slate">{b.transcript_notes}</span>
            </Note>
          )}
        </aside>
      </div>

      {/* Template */}
      <div className="on-dark rise mt-8 rounded-3xl bg-deep-ink p-6 text-canvas sm:p-8" style={delay(0.3)}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-hedvig text-[28px] leading-[1.15] tracking-[-0.01em]">Steal the structure</h3>
            <p className="mt-1 text-[14px] text-canvas/75">A reusable fill-in-the-blanks version of this script.</p>
          </div>
          <CopyButton text={b.template} label="Copy template" dark />
        </div>
        <pre className="mt-5 overflow-x-auto whitespace-pre-wrap font-inter text-base leading-[1.8]">{b.template}</pre>
      </div>

      <details className="mt-6 rounded-3xl bg-soft-meadow px-6 py-3">
        <summary className="min-h-11 cursor-pointer py-2 text-[15px] font-medium">Raw transcript</summary>
        <p className="whitespace-pre-wrap pb-3 pt-1 text-base leading-[1.7] text-slate">{result.transcript}</p>
      </details>
    </section>
  );
}

function Note({
  title,
  tag,
  kind,
  delay: d,
  children,
}: {
  title: string;
  tag?: string;
  kind?: SegmentKind;
  delay: number;
  children: React.ReactNode;
}) {
  return (
    <section className="rise rounded-3xl bg-soft-meadow p-6" style={delay(d)}>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-hedvig text-[22px] leading-[1.25] tracking-[-0.01em]">{title}</h3>
        {tag && (
          <span
            className={`${kind ? `k-${kind}` : "border border-deep-ink/40"} max-w-full rounded-full px-3 py-1 text-[12px] font-medium`}
          >
            {tag}
          </span>
        )}
      </div>
      <div className="text-base leading-[1.5]">{children}</div>
    </section>
  );
}

function CopyButton({ text, label, dark }: { text: string; label: string; dark?: boolean }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // clipboard blocked; nothing useful to do
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      aria-live="polite"
      className={`min-h-11 rounded-full border px-4 py-2 text-[14px] font-medium transition-colors duration-200 ${
        dark
          ? "border-canvas/60 text-canvas hover:bg-canvas hover:text-deep-ink"
          : "border-deep-ink text-deep-ink hover:bg-deep-ink hover:text-white"
      }`}
    >
      {copied ? "Copied" : label}
    </button>
  );
}

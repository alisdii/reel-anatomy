import type { Metadata } from "next";
import Link from "next/link";
import Blobs from "@/components/site/Blobs";
import SiteFooter from "@/components/site/SiteFooter";
import SiteNav from "@/components/site/SiteNav";

export const metadata: Metadata = {
  title: { absolute: "Reel Anatomy" },
  description:
    "Reel Anatomy turns any reel, TikTok or Short into a script breakdown: hook, body and call to action, with a reusable template.",
};

const steps = [
  {
    n: "01",
    title: "Paste a link",
    body: "Drop in the URL of a public reel or video. Tracking junk on the end of shared links is cleaned up for you.",
  },
  {
    n: "02",
    title: "We get the script",
    body: "The spoken words are turned into a transcript. Longer videos take a little more time, and we wait for them to finish.",
  },
  {
    n: "03",
    title: "Read the anatomy",
    body: "An AI model splits the script into hook, re-hook, body beats and call to action, and explains what each part is doing.",
  },
];

const features = [
  { title: "The hook, dissected", body: "What kind of hook it is, and why it stops the scroll." },
  { title: "Beat-by-beat body", body: "Every section quoted from the script, with its purpose beside it." },
  { title: "The CTA, named", body: "Comment keyword, follow, save or link in bio, and what makes it easy to act on." },
  { title: "The formula", body: "The structure as a simple chain, like Hook → Story → Payoff → CTA." },
  { title: "A reusable template", body: "The script rewritten as fill-in-the-blanks, ready for your own topic." },
  { title: "Copy it anywhere", body: "Copy the breakdown as Markdown, or just the transcript. Recent ones stay on your device." },
];

const audience = [
  { who: "Creators", what: "Write sharper hooks by seeing what the best reels in your niche actually do." },
  { who: "Marketers and editors", what: "Study competitors' scripts side by side and spot the patterns." },
  { who: "Ghostwriters", what: "Reverse-engineer a script that works, then rebuild it for a client." },
];

const faqs = [
  {
    q: "Does it watch the video?",
    a: "No. It works from what is said out loud. On-screen text, visuals and music aren't analyzed, so a reel with no speech has no script to break down.",
  },
  {
    q: "Which links work?",
    a: "Public Instagram reels, TikTok videos, YouTube videos and Shorts, X posts and Facebook videos. Private accounts won't work.",
  },
  {
    q: "Is the breakdown always right?",
    a: "It is an AI's reading of an automatic transcript, which can contain misheard words. Treat it as a strong starting point, and check the transcript when something looks off.",
  },
  {
    q: "Where are my breakdowns kept?",
    a: "For now, recent breakdowns are stored in your browser on this device only.",
  },
];

const sample = [
  { tag: "Hook", quote: "Nobody tells you this about editing on your phone.", note: "A curiosity gap that makes you wait for the secret." },
  { tag: "Body", quote: "Most people trim clips one by one. Here's the faster way…", note: "Sets up the problem, then delivers the tip." },
  { tag: "CTA", quote: "Comment “edit” and I'll send you the guide.", note: "A one-word comment keyword that is easy to act on." },
];

function Eyebrow({ children }: { children: React.ReactNode }) {
  return <p className="text-[12px] font-medium uppercase tracking-[-0.02em] text-slate">{children}</p>;
}

export default function AboutPage() {
  return (
    <div className="meadow min-h-dvh overflow-x-clip">
      <SiteNav current="about" />

      <main id="main">
        {/* Hero */}
        <section className="mx-auto grid max-w-[1200px] items-center gap-12 px-4 pb-16 pt-12 sm:px-8 lg:grid-cols-[1.05fr_1fr] lg:pb-24 lg:pt-20">
          <div>
            <Eyebrow>Script breakdowns for short-form video</Eyebrow>
            <h1 className="mt-4 text-balance font-hedvig text-[clamp(2.75rem,7vw,4rem)] leading-[1.02] tracking-[-0.01em]">
              See exactly how a great reel is built.
            </h1>
            <p className="mt-6 max-w-[34rem] text-[18px] leading-[1.5] text-slate">
              Paste a link to any reel, TikTok or Short. Reel Anatomy pulls the script apart into hook, body and call to
              action, so you can learn what works and write your own.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/app"
                className="rounded-full bg-hi-yellow px-6 py-3 text-base font-medium text-deep-ink transition-[filter] duration-200 hover:brightness-95"
              >
                Try it now
              </Link>
              <a
                href="#how"
                className="rounded-full bg-deep-ink px-6 py-3 text-base font-medium text-white transition-colors duration-200 hover:bg-charcoal"
              >
                How it works
              </a>
            </div>
            <p className="mt-5 text-[14px] text-slate">Works with Instagram, TikTok, YouTube, X and Facebook links.</p>
          </div>

          {/* Product card over organic blobs */}
          <div className="relative mx-auto w-full max-w-[34rem] py-14 sm:aspect-[600/540] sm:py-0">
            <Blobs />
            <figure className="relative mx-5 rounded-3xl border border-deep-ink/10 bg-white p-5 sm:absolute sm:inset-x-[7%] sm:top-[12%] sm:mx-0 sm:p-6">
              <figcaption className="flex items-center justify-between text-[12px] font-medium uppercase tracking-[-0.02em] text-slate">
                <span>Example breakdown</span>
                <span className="rounded-full bg-soft-meadow px-3 py-1 normal-case tracking-normal">Sample text</span>
              </figcaption>
              <ul className="mt-4 space-y-4">
                {sample.map((s) => (
                  <li key={s.tag} className="grid grid-cols-[3.5rem_1fr] items-start gap-3">
                    <span
                      className={`rounded-full px-2 py-1 text-center text-[12px] font-medium ${
                        s.tag === "Hook" ? "bg-hi-yellow text-deep-ink" : "border border-deep-ink text-deep-ink"
                      }`}
                    >
                      {s.tag}
                    </span>
                    <div>
                      <p className="text-[14px] font-medium leading-[1.4]">“{s.quote.replace(/[“”]/g, "")}”</p>
                      <p className="mt-0.5 text-[14px] leading-[1.4] text-slate">{s.note}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </figure>
          </div>
        </section>

        {/* How it works */}
        <section id="how" className="scroll-mt-4 bg-soft-meadow">
          <div className="mx-auto max-w-[1200px] px-4 py-16 sm:px-8 lg:py-20">
            <Eyebrow>How it works</Eyebrow>
            <h2 className="mt-3 max-w-2xl font-hedvig text-[clamp(2rem,5vw,3rem)] leading-[1.1] tracking-[-0.01em]">
              From link to breakdown in three steps.
            </h2>
            <ol className="mt-10 grid gap-4 md:grid-cols-3">
              {steps.map((s) => (
                <li key={s.n} className="rounded-3xl bg-canvas p-6 sm:p-8">
                  <span className="text-[14px] font-medium text-slate">{s.n}</span>
                  <h3 className="mt-3 font-hedvig text-[28px] leading-[1.15] tracking-[-0.01em]">{s.title}</h3>
                  <p className="mt-3 text-base leading-[1.5] text-slate">{s.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* What you get */}
        <section className="mx-auto max-w-[1200px] px-4 py-16 sm:px-8 lg:py-20">
          <Eyebrow>What you get</Eyebrow>
          <h2 className="mt-3 max-w-2xl font-hedvig text-[clamp(2rem,5vw,3rem)] leading-[1.1] tracking-[-0.01em]">
            Everything you need to learn from a script.
          </h2>
          <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f) => (
              <li key={f.title} className="rounded-3xl bg-soft-meadow p-6 sm:p-8">
                <h3 className="font-hedvig text-[22px] leading-[1.25] tracking-[-0.01em]">{f.title}</h3>
                <p className="mt-2 text-base leading-[1.5] text-slate">{f.body}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* Who it's for */}
        <section className="bg-soft-meadow">
          <div className="mx-auto grid max-w-[1200px] gap-10 px-4 py-16 sm:px-8 lg:grid-cols-[1fr_1.4fr] lg:py-20">
            <div>
              <Eyebrow>Who it&apos;s for</Eyebrow>
              <h2 className="mt-3 font-hedvig text-[clamp(2rem,5vw,3rem)] leading-[1.1] tracking-[-0.01em]">
                Anyone who writes for short video.
              </h2>
            </div>
            <dl className="divide-y divide-deep-ink/15">
              {audience.map((a) => (
                <div key={a.who} className="grid gap-1 py-5 first:pt-0 sm:grid-cols-[11rem_1fr] sm:gap-6">
                  <dt className="font-hedvig text-[22px] leading-[1.25]">{a.who}</dt>
                  <dd className="text-base leading-[1.5] text-slate">{a.what}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* Good to know */}
        <section className="mx-auto max-w-[800px] px-4 py-16 sm:px-8 lg:py-20">
          <Eyebrow>Good to know</Eyebrow>
          <h2 className="mt-3 font-hedvig text-[clamp(2rem,5vw,3rem)] leading-[1.1] tracking-[-0.01em]">
            Honest answers.
          </h2>
          <div className="mt-8 divide-y divide-deep-ink/15 border-y border-deep-ink/15">
            {faqs.map((f) => (
              <details key={f.q} className="group py-1">
                <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 rounded-2xl py-3 text-[18px] font-medium [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <span
                    aria-hidden="true"
                    className="grid size-8 shrink-0 place-items-center rounded-full bg-soft-meadow text-xl transition-transform duration-200 group-open:rotate-45"
                  >
                    +
                  </span>
                </summary>
                <p className="pb-4 pr-12 text-base leading-[1.5] text-slate">{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        {/* Closing CTA */}
        <section className="mx-auto max-w-[1200px] px-4 sm:px-8">
          <div className="rounded-3xl bg-soft-meadow px-6 py-12 text-center sm:px-12 sm:py-16">
            <h2 className="mx-auto max-w-xl font-hedvig text-[clamp(2rem,5vw,3rem)] leading-[1.1] tracking-[-0.01em]">
              Paste a link. Learn the structure.
            </h2>
            <Link
              href="/app"
              className="mt-8 inline-block rounded-full bg-hi-yellow px-6 py-3 text-base font-medium text-deep-ink transition-[filter] duration-200 hover:brightness-95"
            >
              Open Reel Anatomy
            </Link>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}

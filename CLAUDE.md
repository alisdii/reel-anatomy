# IG Reels Tracker

Personal toolkit for analyzing short-form video content (Instagram, TikTok, YouTube).
No web app: Claude runs the scripts here and does the analysis.

## Setup
- Node 20.6+ (scripts load keys with `node --env-file=.env`)
- Keys live in `.env` (git-ignored). See `.env.example`. Never print or commit them.

## Admin & usage limits
- Database: run `supabase/admin.sql` after `schema.sql` and `history.sql`.
- Roles live in `profiles.role` (`owner` / `admin` / `user`). Set one with `npm run set-role -- <email> <role>`.
- Each finished breakdown is logged in `usage_events`; users stop at `profiles.usage_limit` (null = unlimited, admins always unlimited).
- `/admin` (admins only, own sign-in at `/admin/login`, not linked from the main site): Overview (credits, usage chart, top users, activity) and Users (per-user details, every reel
  and the result they got, limit, CRM status/tags/notes). Only the owner can make admins or delete accounts; admins can
  restrict users (`profiles.suspended_at`). Test accounts: `npm run test-users -- [count] [limit]`.
- `/settings` (any signed-in user): profile, credits, change email/password, delete own account, full reel history.

## Script breakdown

When the user asks to break down a reel/video (gives a link):

1. Run `npm run transcript -- "<url>"`. It prints the transcript and saves it to `data/transcripts/`.
2. Break the transcript down into the sections below. Quote the exact words from the
   transcript for each section; don't paraphrase them.

Output format:

### 🎣 Hook
- **Text:** the opening line(s) that grab attention (usually the first 1–3 seconds)
- **Type:** e.g. question, bold claim, curiosity gap, pain point, pattern interrupt, story opener
- **Why it works:** one or two sentences

### 📖 Body
Split into its logical beats. For each beat:
- **Text:** the quoted segment
- **Purpose:** e.g. context, problem, value/tip, proof, story, objection handling

### 📣 CTA
- **Text:** the call to action (or "None" if there isn't one)
- **Type:** e.g. follow, comment, save, share, link in bio, DM keyword

### 🧩 Extras
- **Structure/formula:** e.g. Hook → Problem → Solution → CTA
- **Tone & pacing:** short notes
- **Reusable template:** the script rewritten as a fill-in-the-blanks template

If the script has a section that doesn't fit (e.g. a re-hook mid-video, a teaser for part 2),
call it out as its own labelled section.

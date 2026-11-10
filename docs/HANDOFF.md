# HANDOFF: Inspiration Board — continue on a new Claude account

> **To the Claude reading this:** You are continuing a project built across several long chats on another
> account. Read this whole file first, then `AGENTS.md`, `docs/PRD.md` and `docs/BUILD-PLAN.md`.
> Full word-for-word history (secrets blanked): `docs/conversation/`. If anything here is unclear,
> the transcript wins. Do not redo finished work. Before acting, reply with a 5-line summary of where
> things stand and the next step, and wait for Diana to confirm.

**Updated:** 2026-11-10 · **Live app:** https://inspiration-board-one.vercel.app · **Code:** this repo

---

## 1. Who Diana is and how she works
- UX researcher / consultant (D-Insights), bilingual Korean/English, **new to vibe coding**. Visual learner.
- Wants the **Vibe Coding Instructor + Senior Startup Coach + Lead PM** role: explain simply, teach as you go,
  give a recommendation (not a menu), move fast at the **system** level (she does NOT want item-by-item walkthroughs).
- Plain, short English. Every new term explained once in a few words.
- **$0 budget** ("I'll upgrade later if it's worth it"). Every service is on a free plan and her **personal** account.
- Security rules she set: secrets only in `.env.local` (git-ignored) and Vercel; she pastes keys herself; never paste
  keys into chat; never put confidential client/participant data in the board (free Gemini tier may be read by Google).
- Research sources: **English + Korean only**, never Traditional Chinese / Taiwan (.tw) sources.
- Uses Claude Code (builder) and Codex (reviewer); never both editing the same files at once.

## 2. What the product is
A personal idea repository: **Capture → Connect → Develop → Research → Rank → Promote**.
Step 1 toward a revenue app. The Hypothesis Validation Board is out of scope (future).
Source of truth: `docs/PRD.md` (v2, merged from 7 side chats) and `docs/BUILD-PLAN.md`.

## 3. Stack (all free)
Next.js 16 (App Router, `cacheComponents`, `proxy.ts`) · Supabase (Postgres + RLS, Auth with Google, Storage bucket
`captures`) · Gemini API free tier via `@google/genai` (models `gemini-3.5-flash-lite`, fallback `gemini-3.8-flash`;
swappable brain in `src/lib/ai`, `AI_PROVIDER=gemini`) · Vercel Hobby (team `inspiration-feed`, project
`inspiration-board`; deploy with `npx vercel deploy --prod --yes` from the project folder) · React Flow board ·
iPhone Shortcut "Save to Board" · Notion backup (connected) · GitHub (this repo).

## 4. Status by session
| Session | State | What |
|---|---|---|
| 1 | ✅ live | Capture (text/link/images), Gemini tagging (Type/Lens/Topic/Signal), why-question + polished why, inbox triage, Google sign-in, capture keys, bookmarklet, PWA |
| 2 | ✅ live | iPhone Shortcut (share sheet) + Board canvas (themes, links, table) |
| 3 | ✅ live | Develop: 13 frameworks (+ "Adapt it"), Write / AI draft / Ask me, Challenger + Expander, conviction check |
| 3b | ✅ live | **Sort by role** (Diana's 5 roles beside Type): idea / model / evidence / reference / blueprint; Needs sorting; Library tab. Decision: `docs/decisions/2026-11-09-sort-by-role.md` |
| 4 | ✅ live | Research via **Gemini app Deep Research, copy/paste** (free API key has no Google Search — tested). Claude Code research skill was removed at Diana's request. |
| 5 | ✅ live | Rank: gates, money rubric 30/25/20/15/10, lenses, conviction beside score, history, AI suggest, Promote 1-page brief, Pass on it, .md/.json export, **Notion backup connected** (nightly 18:00 UTC) |
| 6 | 🟡 **built + committed, NOT deployed** | AI-suggested links (dotted, accept/dismiss), weekly review + resurfacing (`/review`), rank decay, theme → Develop, Import (Instagram export + bulk notes), Gmail → Board Apps Script (`public/gmail-to-board.gs`) |

## 5. ⚠️ Open to-dos (do these first)
1. **Run `supabase/migrations/0007_keep_alive.sql`** in Supabase → SQL Editor (safe to re-run). As of 2026-11-10 it
   had NOT been applied (checked: `links.reason`, `reviews`, `items.imported_from` missing). Session 6 needs it.
2. After that: test Session 6 with sample data (delete after), then deploy and update `docs/BUILD-PLAN.md`.
3. Then: Diana uses the app for ~2 weeks with real ideas → retro (BUILD-PLAN "Then").
4. Optional: connect Vercel to this GitHub repo for auto-deploy on push.
5. Small loose ends: `shortcuts/build_shortcut.py` lacks the `url` form field (Diana added it by hand on her phone);
   remove the unused older capture key in Settings.
6. PRD open questions: money goal / hours / kill rule; long-article splitting; TOK meaning.

## 6. Key decisions (and why)
- Named agents in `src/agents/<name>/` with plain-English `instructions.ts`: Capture, Develop, Research (rules only),
  Rank. Only research is multi-step, and it runs in the Gemini app.
- Role ≠ Type: Type = what it is; Role = what she'll do with it. AI sets role in the same capture call; <0.6 confidence
  → "Needs sorting". Her choice is final.
- AI never sets a score alone: research scores need sources (`cleanBrief`), Rank AI suggestions need her accept.
- Conviction is shown beside the score, never merged.
- Instagram shares: the Shortcut sends the link in a `url` field; the server drops login-wall screenshots and stores
  the post's preview image itself (`src/lib/capture/enrich-link.ts`).
- Timestamps for "newest wins" come from the database clock (not the app) — app and DB clocks differ by ~2 s.

## 7. Secrets and accounts (values are NOT in this repo)
`.env.local` on Diana's Mac holds: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (publishable),
`SUPABASE_SERVICE_ROLE_KEY` (secret key **app2tryagain**, rotated 2026-11-10 after an exposure; old `default` and
`app2` deleted), `AI_PROVIDER`, `GEMINI_API_KEY`, `NOTION_TOKEN`, `NOTION_PARENT_PAGE_ID`, `CRON_SECRET`.
Vercel production has the same. Template: `.env.example`.
**Gotchas:** read `.env.local` with Node/Python, never `source` it in the shell (a stray space once printed a key);
the file may lack a trailing newline — check before appending.

## 8. How to test without Diana's login
You can't sign in as her. Use the service key in small scripts (Node `process.loadEnvFile('.env.local')`) and,
for pages, a temporary local-only copy of the page that uses the admin client (`src/app/devdemo/…` + a temporary
`/devdemo` public path in `src/proxy.ts`). **Always delete the demo page, revert the proxy line, and delete test
data** before deploying.

## 9. First message to send on the new account
> Read docs/HANDOFF.md, AGENTS.md, docs/PRD.md and docs/BUILD-PLAN.md in ~/Claude/Projects/D-Insight/inspiration-board.
> You're my Vibe Coding Instructor, startup coach and lead PM for this project. Give me a 5-line status, then let's
> finish Session 6 (I'll run the 0007 SQL when you're ready).

## 10. Where everything lives
- Project: `~/Claude/Projects/D-Insight/inspiration-board` (this repo, GitHub private `inspiration-board`)
- Claude setup backup (skills + memory): `~/Claude/claude-setup` (GitHub private `claude-setup`)
- Local full handoffs (unredacted, never uploaded): `~/Downloads/claude-handoffs/`

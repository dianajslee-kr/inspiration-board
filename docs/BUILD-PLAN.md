# Build plan (v2, merged 2026-11-06)

Project folder: `~/Claude/Projects/D-Insight/inspiration-board`. Full spec: `docs/PRD.md`.

## Before Phase 1: Diana sets up (about 20 min, all free, all with personal accounts)
1. **GitHub** account.
2. **Supabase** project `inspiration-board` (closest region; save the DB password).
3. **Gemini API key (free)** at aistudio.google.com → Get API key, signed in with your **personal** Google account. No card needed.
4. **Vercel**: sign in with GitHub.
Google sign-in (Google Cloud OAuth client) is set up together in Phase 1.
Cost: $0 (free plans only; see PRD "Cost"). Keys go into `.env.local` by Diana herself, never in chat, never committed.
Mac already has Node 22 + Git. No other CLIs are needed (we use the web dashboards + npx).

## Session 1: Capture + auto-tagging (F1, basic triage) ✅ DONE 2026-11-07
Live: https://inspiration-board-one.vercel.app (deploy: `npx vercel deploy --prod` from the project folder).
**Goal:** capture a note or screenshot from iPhone or laptop, see it tagged in KR/EN, with the why-answer saved on it.

| Phase | Build | Learn | Done when |
|---|---|---|---|
| 0. Setup (~20 min) | Next.js app, git, Supabase connection, `.env.local` | How the pieces connect; secrets stay out of git | App runs at localhost |
| 1. Schema + auth (~40 min) | Core tables: `items`, `attachments`, `sources`, `tags` (EN/KO labels, Type + Lens seeded), `item_tags`, `themes`, `item_themes`, `links`, `capture_keys`; Storage bucket; **Google sign-in** | Why the schema comes first; how sign-in works | Tables visible; you can sign in with Google |
| 2. Capture (~50 min) | Quick-capture page: text box; **image upload (must-have): drag/paste/photo picker/camera, several images per item, HEIC→JPG, resize**; thumbnails; link-only saves with best-effort preview + Instagram/Threads embed; `/api/capture` endpoint that accepts a capture key | Reading/writing data; file uploads; one door, many keys | A note, a bare Instagram link, **and** a 3-screenshot item all persist after refresh |
| 3. Auto-classify (~45 min) | `src/lib/ai` module (swappable brain) + **Capture agent** in `src/agents/capture/`; Gemini free model reads text + images (KR/EN) → title, summary, Type, Lens, Topic, Signal tags | Structured JSON prompts; sending images to an AI model | Items, incl. screenshots, are tagged within seconds |
| 3b. Why-question (~25 min) | Pop-up with item-specific question; save answer; re-tag; hover card (why, date, themes) | Human-in-the-loop design | Hover shows why you saved it |
| 4. Triage list (~30 min) | Accept/edit/remove tags; filter by Type/Lens | Editing AI output | Fix a wrong tag in one click |
| 5. Ship (~20 min) | GitHub → Vercel; add to iPhone home screen; bookmarklet | The deploy loop | Works on your phone and laptop |

About 4 hours. If short on time, Phase 4 moves to Session 2. Phases 0–3b are the core.

## Later sessions
| Session | Build |
|---|---|
| **2** ✅ | **iOS Shortcut (generated + signed: `shortcuts/build_shortcut.py`; `file` field needed one manual tap after import)** · ** "Save to Board"** (share sheet: link + screenshot + Why?), then the **unified canvas**: sticky notes colored by Type, affinity groups = themes, drag to regroup, draw links, free-idea notes, table drawer |
| **3** ✅ | **Develop:** framework library (13, in `src/agents/develop/frameworks.ts`; suggested by Type), Write / AI draft / Ask me per field, Challenger + Expander chats, conviction check. Tables: `developments`, `develop_messages` (0003) |
| **3b** ✅ | **Sort by role** (decision: `docs/decisions/2026-11-09-sort-by-role.md`): Role beside Type — idea / model / evidence / reference / blueprint, set by the Capture agent; Inbox "Needs sorting" (<0.6 confidence); **Library** tab (References grid, Playbooks, Evidence); "Used for →" / "Supports →" links; Develop only for idea/model/evidence; **Adapt it** framework for models. (0004) |
| **4** ✅ | **Research, Phase A ($0, Gemini app):** Research page per idea (🔎 on Develop) with 3-step copy → Gemini Deep Research → paste back; honesty checks (`cleanBrief`: unsourced → AI inference, unsourced scores dropped, .tw sources removed); brief view: verdict, 6 sections, 👍/👎 per section, suggested scores, competitors table, numbered sources, history. Tables `enrichments`, `competitors` (0005). Phase B (in-app search) needs Gemini billing. |
| **5** ✅ | **Rank + Promote:** Rank tab (Next to Build, Leaderboard, compare 2–4, editable weights) · per idea: hard gates, money rubric, lenses, conviction beside score, score history, ✨ AI suggest (Gemini) · Promote 1-page brief (✨ AI draft, needs both gates + a real observation, frozen + dated) · Pass on it (one line why) · exports: brief .md, full backup .json (Settings) · Notion backup built, **off until connected**. Tables 0006. |
| **6** ✅ | **Keep it alive:** AI-suggested links (dotted, keep/dismiss on Board + cards), weekly review + resurfacing (`/review`, Inbox banner), rank decay (4-week grace, −1 per 2 weeks, max −15), theme → Develop, Import (Instagram saved-posts export + bulk notes), Gmail → Board Apps Script (`public/gmail-to-board.gs`, Settings). Migration 0007. |
| **Then** | 2 weeks of using it with real ideas → retro. After v1: at most 1 board session per month. |

## Where we left off (2026-11-09)
- **Live:** https://inspiration-board-one.vercel.app — Sessions 1, 2, 3 and 3b deployed; all code committed. Migrations 0001–0004 run.
- **Diana's to-dos in the app:** sort the 2 posts in Inbox → Needs sorting; delete "Development and server debugging screenshots"; check the decision-log post's role; try a "Used for →" link (needs a Saju clinic idea saved first).
- **Not tested live while signed in:** Develop buttons and Library linking (tested locally with real data only).
- **Small loose ends:** add the `url` form field to `shortcuts/build_shortcut.py` (Diana added it by hand on her phone); remove the unused older capture key in Settings; GitHub backup + auto-deploy not set up.
- **2026-11-11:** Sessions 4, 5 and 6 done and live. Code on GitHub (`dianajslee-kr/inspiration-board`); **Vercel auto-deploys every push to `main`**. **Next:** 2 weeks of real use → retro.
- **Notion backup setup (when Diana wants it):** notion.so/profile/integrations → New integration (internal) → copy the secret → in Notion, open the page to back up into → ••• → Connections → add the integration → copy the page link. Put `NOTION_TOKEN` and `NOTION_PARENT_PAGE_ID` in `.env.local` and Vercel (production), redeploy. Nightly cron `/api/cron/notion` (18:00 UTC) uses `CRON_SECRET` (already set on Vercel).

## Working with Claude Code + Codex
One builds, the other reviews. E.g. Claude Code builds a slice → Codex reviews the diff. Never both editing the same files at once. Commit after every phase that works.

## Where to talk about this project
The main chat "💡 Inspiration Feed & Board discovery". Update this file and PRD.md from there only.

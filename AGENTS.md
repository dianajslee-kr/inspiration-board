<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Project: Inspiration Feed & Board
- Spec: `docs/PRD.md` (source of truth). Phases: `docs/BUILD-PLAN.md`. Read both before building.
- Owner is new to coding: explain each step in plain words, build in small vertical slices, commit after each working phase.
- Secrets live only in `.env.local` (git-ignored). Never print, log or commit key values.
- Inputs are mixed Korean/English. AI runs on the Gemini API free tier ($0 budget). All AI calls go through `src/lib/ai` with `AI_PROVIDER` (gemini now, claude later). Check current free model IDs in Google's docs before coding. No confidential client/participant data.
- Claude Code and Codex both work here: one builds, the other reviews. Don't edit the same files at once.
- Gemini models verified working with this key (2026-11-06): default `gemini-3.5-flash-lite` (fast, answered correctly in Korean). `gemini-3.8-flash` returned 503 "high demand" on the free tier → treat as optional fallback. `src/lib/ai` must retry on 503/429 and fall back to the other model, and never block saving a capture if AI fails (item stays `raw`, tagged later).

## GitHub (since 2026-11-10)
Code lives in the private repo `github.com/dianajslee-kr/inspiration-board` (branch `main`). After every phase
that works: commit, then `git push`. New account / new chat: start by reading `docs/HANDOFF.md`.
Never commit `.env.local` or any key. **Vercel auto-deploys every push to `main`**, and blocks commits whose
author isn't a GitHub account: commits must be signed `Diana Lee <353098079+dianajslee-kr@users.noreply.github.com>`
(set in this repo's git config; check with `git config user.email` on a new machine). Run any new SQL migration in
Supabase BEFORE pushing code that needs it. Diana's Claude skills + memory backup: private repo `dianajslee-kr/claude-setup`
(`~/Claude/claude-setup/sync.sh` refreshes it).

# Inspiration Feed & Board — PRD (v2, merged)

Merged 2026-11-06 from the main discovery chat and 7 side chats. This file is the single source of truth. Change it here, not in side chats.

## Vision and framing
Step 1 of a larger mission: find and build a vibe-coded app that makes money and fits Diana's skills, values and passion.
The board is a **long-running idea repository**: a place she keeps adding to for years, which always tells her what to build next. It hands ideas with evidence attached to the future **Hypothesis Validation Board** (out of scope).

**Rule:** once v1 works, the board gets at most **1 build session per month**. Build time goes to whatever comes out of the Next to Build queue.

## Cost: $0 to run (decided 2026-11-06)
Personal project → everything runs on free plans. Upgrade only if the app proves worth it.

| Piece | Plan | Free limits to know (checked 2026-11-06) |
|---|---|---|
| GitHub | Free | — |
| Vercel | Hobby (free, personal use) | — |
| Supabase | Free | 500 MB database · **1 GB file storage, 50 MB max per file** · 5 GB egress/month · 2 active projects · **pauses after 1 week of no activity** (one click to un-pause; no data lost) |
| AI brain | **Gemini API free tier** (key from Google AI Studio, personal Google account, no card) | Daily request limits per model, shown in AI Studio. No free Google Search grounding on Gemini 3+ models. |

**Diana's subscriptions (Gemini Plus, Claude Max) do not cover API use.** They are for chatting and building. Claude Max = build the app in Claude Code (until it ends). Gemini Plus = manual deep research in the Gemini app.

**Swappable brain:** all AI calls go through one module (`src/lib/ai`). `AI_PROVIDER=gemini` today; switching to `claude` later = add Claude credit + change one setting. Prompts and JSON output shapes stay the same.

**Free-tier data rule:** on the unpaid Gemini API, Google uses submitted content to improve its products and human reviewers may read it. Google's terms say not to send sensitive, confidential or personal information. → **No confidential client or participant data in the board.** (Paid tier removes this.)

**Storage rule:** images are resized/compressed before upload (target under 500 KB each) so 1 GB lasts thousands of screenshots.

## User
Diana (solo founder, UX researcher, bilingual KR/EN). Single-user now; designed so multi-user is possible later.

## Success criteria (v1)
These are Diana's four criteria. No tag-accuracy or "N items promoted" targets.
1. **Capture is quick, efficient and accurate.** Under 10 seconds (the why-question is optional and not counted). Text and diagrams in screenshots, photos and PDFs are transcribed correctly. Spot-check: 9 of 10 captures need no fixes.
2. **Sources and theory are cited correctly.** Every item keeps its origin. The AI cites only sources it actually retrieved; no made-up citations; unsourced claims are marked *unverified* / *AI inference*.
3. **It brings fresh insight.** Research briefs show things she didn't know. She rates each section *new to me / already knew / irrelevant*.
4. **Confidence and excitement.** A conviction check (excitement 1–5; worth developing yes / not yet / no) shows a few ideas she'd happily spend evenings on.

## AI agents (one job each)
Each phase's AI is a **named agent** with its own instruction file in `src/agents/<name>/` (prompt + JSON output shape). All call the swappable brain in `src/lib/ai`. Diana can read and improve one agent at a time.

| Agent | Phase | Kind | What it does |
|---|---|---|---|
| **Capture agent** | F1 | Single AI call, automatic on save | Reads text + screenshots (KR/EN), writes title/summary, Type/Lens/Topic/Signal tags, the tailored why-question; re-tags when the why-answer arrives |
| **Connect agent** | F2 | Single call, automatic | Places new notes near similar ones, suggests theme groups and dotted links |
| **Develop agent** | F3 | Conversation, on request | Fills framework fields (AI draft / Ask me); Challenger + Expander voices |
| **Research agent** | F3b | Phase A: **Gemini app Deep Research** (copy/paste, checked by the app); Phase B: in-app with search | Plans queries → searches the web (EN + KR) → reads sources → checks every claim has a source → writes the brief, competitors, verdict and suggested scores |
| **Rank agent** | F4 | Single call, on request | Suggests gate answers and rubric scores from linked evidence; Diana confirms |

Only the Research agent is a full agent: it is the only job that needs several steps and tools. The rest are single calls, which keeps them fast and inside the free daily limits.

## Pipeline
`Capture → Connect → Enrich (AI) → Develop → Research → Rank → Promote`
Stages: `raw → enriched → developing → ranked → promoted` (or `archived`).
Final output: a **Next to Build queue** of 1–3 promoted items.

## App shape
A simple app with 3 tabs, opened as a **pinned browser tab** (laptop) or a **home-screen icon** (iPhone PWA):
**Board** (canvas + table) · **Develop** · **Rank**.

## Key user flows
The F1–F4 structure is Diana's original. Additions sit inside the steps.

**F1 Capture**
Paste text or a URL, type a note, or upload a screenshot/photo/PDF, from the app or a share shortcut → Save (stored right away) → one AI-tailored **why-question** ("Why did you save this?"); answer in one line, tap a suggested theme, or skip → AI enriches in the background: title, summary, Type, Lens, Topic and Signal tags, text and diagram structure read from images. The why-answer is the strongest signal.
- Skipped why-questions show a "why?" badge in triage.
- If the why-answer arrives later, the item is re-tagged.

**F2 Connect + Triage (one canvas)**
- **Canvas** (Mural-style, React Flow) is the main Board screen. Sticky notes; **note color = Type**.
- **Affinity grouping:** AI places new notes near similar ones. Labeled groups = **themes**; renaming a group renames its theme. Items that don't fit sit in an "Unsorted" area.
- **You move things:** dragging a note into a group = confirmed theme link. Notes you placed stay put when the AI re-sorts.
- **Draw links** between notes (label: causes / supports / contradicts / related). AI-suggested links are dotted; click to accept or dismiss.
- **Free ideas:** double-click empty space to write your own note (`source_type = my_idea`).
- **Clusters** can be named and sent to Develop as one item.
- **Table drawer** slides up under the canvas, showing the same data. Editing in either place updates both.
- **Hover card** (long-press on mobile): why-answer, date saved, themes, source.
- Accept/edit tags, merge duplicates, archive, or move to Develop.

**F3 Develop**
Open an item → choose a **Framework** (AI suggests 2–3 based on Type and what's still empty) → fill in its fields (**Write / AI draft / Ask me**) → AI acts as **Challenger** and **Expander** → developments build up on the item → **conviction check** at the end.

**F3b Research this** (button on item detail and hover card)
See "Research" section below.

**F4 Rank + Promote**
Hard gates → money rubric score → conviction shown beside it → Leaderboard and side-by-side compare → **Promote** writes the 1-page brief → item joins the Next to Build queue. If an idea isn't promoted, log one line saying why.

## Role: what you'll do with it (added 2026-11-09)
Every post gets one **Role** beside its Type (Type = what it is; Role = what you'll do with it).
💡 idea → Develop · 🔁 model → Develop with "Adapt it" · 📌 evidence → "Supports →" an idea, feeds Rank ·
🎨 reference → Library grid, "Used for →" an idea · 🧩 blueprint → Library Playbooks, "Used for →" an idea.
The Capture agent sets it (no extra AI call); low confidence → Inbox "Needs sorting"; Diana's pick is final.
Full reasoning: `docs/decisions/2026-11-09-sort-by-role.md`.

## Tags vs. themes

**Tags = what the item *is*.**

| Kind | Rule | Values |
|---|---|---|
| **Type** | Exactly 1, fixed list; sets note color | App Concept · Observed Problem · Market Trend · Business Model · Signal/Evidence · Inspiration |
| **Lens** | 0–3, fixed list, sub-tags allowed | **Aesthetics** (UI/interaction · brand/visual identity · content/tone · physical/packaging) · **Customer Insight** (direct quote · observed behavior · workaround · unmet need) · **Global** (market: KR · TW · JP · NA · other · localization/culture gap · cross-border opportunity) · **Monetization** (pricing · revenue model · willingness-to-pay signal · cost/margin) · **Tech/AI** (AI capability · new platform/tool · automation · build-feasibility) |
| **Topic** | 0–5, open; AI reuses existing tags before creating new ones | fintech, K-culture, language learning… |
| **Signal** | Optional | pain · spend · workaround · trend |

- **Bilingual:** every tag has an English and a Korean label (e.g. *Observed Problem / 관찰된 문제*). AI titles and summaries follow the language of the input. Why-answers are kept exactly as written, never translated or edited.
- Every AI tag stores `confidence` and `confirmed`; unconfirmed tags look different.
- AI adds a Lens only when it's clearly there. A missing lens is better than a wrong one.
- Monetization → WTP signal feeds the "proven spend" score. Customer Insight items count as evidence.

**Themes = why it matters *to Diana*.** They come from why-answers and canvas groups.

## Develop: Framework library
| Group | Framework | Fields |
|---|---|---|
| Problem | Problem framing | Who has it? · When? · How solved today? · What does it cost them? |
| Problem | 5 Whys | Surface problem → why ×5 → root cause |
| Problem | Jobs to be done | When I… · I want to… · so I can… · What gets in the way? |
| Theory of Knowledge | How do we know? | My evidence · Seen / felt / statistic? · Whose view is missing? · What would prove me wrong? |
| Theory of Knowledge | Knower's bias | Why do *I* notice this? · Am I the target user? · Who sees it differently? |
| Academic | Discipline scan | Which fields study this · Key theories · What research found · Open gaps |
| Academic | Theory fit | Pick a theory → what it predicts → where the idea breaks it |
| Market research | Landscape | Direct competitors · Substitutes · Workarounds · Who failed and why |
| Market research | Demand signals | Search/social signals · Anyone paying now? · Why now? |
| Market research | Sizing (rough) | Who pays · How many · Price × count |
| Business | Model sketch | Who pays · For what · How often · Cost to serve |
| Founder fit | Why me? | Unfair advantage · Care in year 2? · Who I already know |
| Assumptions | Assumption map | Riskiest assumptions · known / unknown |

*Built (Session 3): frameworks live in code (`src/agents/develop/frameworks.ts`), not a table; suggestions are rule-based by Type (no AI call). Chats are stored in `develop_messages` (thread ask / challenger / expander).*

*Open: is "Theory of Knowledge" IB-style TOK, or epistemology more broadly? (Assumed IB-style.)*

**Fill-in modes (per field)**
- **Write:** you type it.
- **AI draft:** Claude fills it from the note, why-answer and earlier frameworks; saved unconfirmed; accept (✓) or edit (✎).
- **Ask me:** Claude asks one question at a time; your replies fill the field.
- Each field records its origin (`user` / `ai` / `ai_edited`). Each framework shows progress (2/4).

**Two voices** (gochal style: one question at a time, lay out trade-offs instead of answers, end by asking which direction to take)
- **Challenger:** strongest reasons it fails · steelman the existing alternative · skeptical-investor questions.
- **Expander:** change the user · borrow from other industries · scale up or down · connect to your other themes.

**Conviction check** (end of Develop, again at Rank): excitement 1–5 · worth developing into a concept and testing? yes / not yet / no.

**Skills to adapt into framework prompts:** gochal, assumption-mapper, so-what-checker, ideo-method-cards, consulting, deep-research, ai-research-partner, research-question-sharpener, gap-analysis. Until the app has Develop, run them directly in Claude Code on real ideas.

## Research this (one feature, one brief)
**Phase A ($0, now — decided 2026-11-10): research runs in the Gemini app (Deep Research, Gemini Plus).** Diana wants Gemini, not Claude Code. The free Gemini API key gets **no Google Search** (tested 2026-11-10: 3.5 / 3.8 return quota 0 for search; the 2.5 models with free search are closed to new users), so research can't run inside the app at $0. Flow on the idea's Research page: ① *Copy prompt & open Gemini* → choose Deep Research, paste, send → ② *Copy the "make it JSON" message*, send it after the report → ③ paste Gemini's reply → the app checks it (`cleanBrief`) and saves it. Rules live in `src/agents/research/instructions.ts`.
**Phase B (after upgrade):** turn on billing for the Gemini key (paid tier includes 5,000 free search requests/month on Gemini 3 models) → in-app **Research this** with Google Search grounding, no copy-paste. Trigger: on demand from the item or hover card; automatically when excitement is 4 or higher. **Daily cap: 20 runs** (editable).
**Search languages: English + Korean only.** No Traditional Chinese / Taiwan sources.

**Steps:** plan 3–5 queries and show them → web search (about 30–60 seconds, with progress) → brief → you rate each section.

**Brief sections**
1. **What's out there:** competitors, substitutes, workarounds.
2. **Is anyone making money?** Pricing model, funding/revenue/traction signals, failed attempts and why. Each competitor is saved to the `competitors` table, which grows over time.
3. **Recent signals:** dated trends, launches and funding from the last 12 months.
4. **Counter-evidence:** who tried and failed, and the strongest reasons it might not work.
5. **Fresh angle:** a connection to your themes you might have missed.
6. **Open questions:** what evidence can't answer yet; these become Validation Board inputs.
7. **Verdict:** crowded · proven but beatable · open space · dead for a reason. Plus **suggested scores** for you to confirm.
8. **Sources:** numbered; every claim links to one.

**Rules:** cite only retrieved sources; show publish dates; unsourced claims are labeled *AI inference* and never set a score alone; no trend hype as fact. After 30 days the button shows "Refresh (last run …)". A re-run keeps the old brief and adds "What changed since last time."

## Rank: gates, rubric, conviction

**1. Hard gates.** The idea must pass both to be promoted.
- **Unfair access:** can I reach these users faster than most founders?
- **Bridge advantage:** does it sit between Korea and the West, or between research and product?
- *Trade-off accepted:* good ideas with no bridge angle stay saved but are never promoted.

**2. Money rubric.** 1–5 each; weights editable.

| Criterion | Weight |
|---|---|
| People already pay for something like this (proven spend) | 30% |
| You can reach buyers without ads | 25% |
| MVP buildable in 2–4 weekends | 20% |
| Low upkeep (no support load, no liability data) | 15% |
| You'd enjoy it | 10% |

**Weighted lenses** (add to the score, can't block): **Seen it, not imagined it** · **Values check** (proud to explain how it makes money).
Skill-fit context includes KR/EN, KR/TW recruiting and UXR.

**3. Conviction beside the score.** Shown side by side, never merged:
- High conviction + high evidence → move to validation.
- High conviction + low evidence → what the Validation Board tests.
- Low conviction + high evidence → a good business, maybe not yours; take a second look.

**4. Over time.** Scores keep a history. AI can re-score from new linked evidence and show what changed, for your approval. Ideas with no new evidence slowly decay in rank.

## Promote: the 1-page brief
A promoted item is frozen, dated and exported. No prototype, real pricing or precise market size needed.
1. **Problem:** who has it, what hurts, and at least 1 real observation (a quote, post or behavior).
2. **Why me:** which gates and lenses it passes, and why.
3. **Riskiest assumption:** what must be true, and what finding would kill it.
4. **Cheapest next step:** the first discovery activity.

Not promoted → log a one-line reason (to reveal blind spots later).

## Long-running features (keep the repository alive)
- **Weekly review prompt:** "You added 6 items; 2 match existing ideas. Triage?"
- **Resurfacing:** an old idea comes back when a new item relates to it.
- **Decay:** ideas without new evidence drop slowly in rank.

## Notion backup
| Layer | What | When |
|---|---|---|
| Safety backup | Every item (raw text, tags, stage, why-answer) synced to one Notion database | Nightly / on save |
| Promoted brief | One Notion page per promoted idea, using the 4-question template, frozen and dated | On Promote |

## Capture channels (all post to one endpoint: `/api/capture`)
Instagram and Threads saved posts are the main source. **No API can read saved posts** (Instagram's personal-data API shut down Dec 2024), and scraping is fragile and against their rules. So: **change one habit**. Tap **Share → Save to Board** instead of only Save.

| Channel | How | When |
|---|---|---|
| Quick-capture page (PWA, iPhone home screen): text + image upload | Part of the app | Session 1 |
| Bookmarklet (laptop browser) | 5 min | Session 1 |
| **iOS Shortcut "Save to Board"** in the share sheet: link + screenshot + "Why?" pop-up. Covers Instagram, Threads, KakaoTalk, LINE, Notion. | Apple Shortcuts | Session 2 |
| Instagram data export: import old saved posts | Bulk import | Session 6 |
| Bulk import of old notes/journals (AI splits into items) | Upload | Session 6 |
| Email forwarding (body = why-answer) | Inbound address | Session 6 |
| Chrome extension (right-click → Save to Board) | Extension | Later |
| Voice via Shortcut dictation | Add-on | Later |

Screenshots matter because Instagram/Threads links sit behind a login. Claude reads the screenshot (Korean or English); the why-answer adds context.

### Link-only captures (e.g. just an Instagram post URL): allowed
- Always saved. A link alone is a valid capture.
- **Best-effort preview:** the server tries to read the page's public preview (caption snippet, author, thumbnail). Instagram often blocks this, so it may come back empty.
- **Embed in the card:** public Instagram/Threads posts are shown as an embedded post in the hover card and item detail, so Diana can see the post without leaving the app. (The AI can't read the embed.)
- **Tagging:** the AI uses whatever preview it got + the why-answer. If both are thin, the item is tagged with low confidence and shows an **"Add a screenshot for better tagging"** badge. Adding an image later re-tags it.
- Source platform is detected from the URL (instagram / threads / etc.).

### Image upload: must-have (Session 1)
- Upload from the app: drag-and-drop, paste (Cmd+V), or the iPhone photo picker / camera.
- **Several images per item** (e.g. an Instagram carousel or a multi-screenshot thread).
- Accepted: PNG, JPG, HEIC (iPhone, converted to JPG on upload), WebP, PDF. Large images are resized before upload; max ~10 MB each.
- An image can be the whole capture (no text) or added to a link or note.
- Claude reads each image: text (KR/EN) + diagram structure + one-line description. The original is always kept.
- The iOS Shortcut (Session 2) sends screenshots to the same endpoint.
Not at first: Zapier, Readwise or similar. They add cost and keep rules outside the app.

## Auth
- **Google sign-in** (Supabase Auth): one tap. Avoids magic links opening in Safari instead of the home-screen app.
- **Personal capture key** for the Shortcut, bookmarklet and email forwarding, which can't sign in normally.
- API keys live in `.env.local` only. Diana pastes them herself; never in chat; never committed.

## Data schema
```
items
  id, user_id, created_at, raw_content, source_url
  source_type (note|journal|social|article|image|my_idea|other)
  source_platform (instagram|threads|kakaotalk|line|notion|email|web|other)
  title (AI), summary (AI), language ('ko'|'en'|'mixed')
  stage (raw|enriched|developing|ranked|promoted|archived)
  parent_id (merges)
  why_question, why_answer, why_answered_at
  canvas_x, canvas_y, width, height, pinned_by_user (bool)
  conviction_excitement (1–5), conviction_worth_it ('yes'|'not_yet'|'no'), conviction_rated_at
  not_promoted_reason

attachments
  id, item_id, storage_path, mime_type, kind ('image'|'pdf'|'screenshot')
  extracted_text (AI), diagram_description (AI)

sources
  id, item_id, url, title, author, platform, published_at, captured_at

tags
  id, name_en, name_ko, kind ('type'|'lens'|'topic'|'signal'|'custom')
  parent_id (sub-tag → its lens), is_system (bool), color (type tags)

item_tags
  item_id, tag_id, origin ('ai'|'user'), confidence (0–1), confirmed (bool)

themes
  id, name, description, created_at, origin ('ai'|'user'), canvas_x, canvas_y, color

item_themes
  item_id, theme_id, origin ('ai'|'user'), confirmed (bool)

links                       -- canvas arrows + evidence links
  id, from_item_id, to_item_id
  label ('causes'|'supports'|'contradicts'|'related')
  origin ('ai'|'user'), confirmed (bool)

clusters
  id, name, canvas_x, canvas_y, width, height
cluster_items
  cluster_id, item_id

frameworks
  id, name, group, fields (JSON: [{key, question, help}]), needs_web (bool)

developments
  id, item_id, framework_id, field_key, content
  origin ('user'|'ai'|'ai_edited'), sources (JSON), created_at

references                  -- theories/studies the AI cites
  id, item_id, name, citation, url, verified (bool)

enrichments                 -- "Research this" briefs
  id, item_id, status (running|done|failed), created_at
  trigger ('manual'|'auto_excitement'), queries (JSON)
  brief (JSON sections), verdict ('crowded'|'proven_beatable'|'open_space'|'dead_for_reason')
  suggested_scores (JSON), sources (JSON), section_ratings (JSON)
  previous_enrichment_id

competitors
  id, enrichment_id, name, url, markets (text[]), pricing_model
  money_signal ('revenue'|'funding'|'traction'|'failed'|'unknown')
  evidence_note, source_url, source_date

gate_checks
  item_id, gate ('unfair_access'|'bridge_advantage'), passed (bool), note, checked_at

scores                      -- history kept: one row per scoring
  id, item_id, criterion, value (1–5), note, origin ('user'|'ai_suggested'), scored_at

rubric_weights
  criterion, weight

promoted_briefs
  id, item_id, problem, observation, why_me, riskiest_assumption, cheapest_next_step
  promoted_at, notion_page_url

capture_keys
  id, user_id, key_hash, label, created_at, last_used_at
```

## Tech stack
| Need | Pick |
|---|---|
| App | Next.js + TypeScript + Tailwind |
| Database, auth (Google), image storage | Supabase (Postgres + Auth + Storage) |
| Classify, read images, why-question, Develop voices | **Gemini API free tier**: a current free Flash model (confirm exact model ID in AI Studio at build time) |
| Research agent | Phase A: Gemini app Deep Research via copy/paste, checked and saved by the app ($0). Phase B: in-app Google Search grounding after enabling Gemini billing. |
| Upgrade option | Claude Haiku 5.5 (classify) + Sonnet 5.5 (develop, research) via `AI_PROVIDER=claude` |
| Canvas | React Flow (MIT) |
| Similarity (later) | Embeddings + pgvector |
| Backup | Notion API |
| Phone capture | Apple Shortcuts (iPhone) |
| Hosting | Vercel |
| Version control | Git + GitHub from day 1 |

## Open questions (don't block Phase 0)
1. **Money goal:** target $/month, hours per week, kill rule (e.g. "no payer within 60 days → next idea").
2. **Long article/journal paste:** one note, or AI splits it into one note per idea?
3. **Theory of Knowledge:** IB-style TOK or epistemology broadly?

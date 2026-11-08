# 고찰: Sort saved posts by role before Develop
Date: 2026-11-09

## Problem
Every saved post was treated as an idea to develop. Most saves are not ideas: they are visual references,
business models to adapt, how-to blueprints, or evidence. Two pains: (1) Develop is pushed on things that
aren't ideas (e.g. "Who has this problem?" about a feather pattern); (2) references are hard to find again.
Data at the time: 10 of 14 items had Type = Inspiration, so Type wasn't separating anything.

## Landscape
| Approach | Why it exists | Strength | Weakness |
|---|---|---|---|
| Replace Type with tiers | One label answers "what do I do with it" | Simple | Loses Market Trend / Observed Problem detail Rank needs |
| Add Role beside Type | Type = what it is; Role = what I'll do with it | Keeps both signals | One more label per post |
| Ask at capture | Human is always right | Accurate | Extra tap, people stop answering |
| AI sorts, human reviews unsure ones | Zero-friction capture | Fast | Sometimes wrong → "Needs sorting" list |

## Trade-off axes
- Simplicity ←→ information kept: chose information (Role added beside Type).
- Capture speed ←→ sorting accuracy: chose speed (AI sorts; review only low-confidence).
- Fewer buckets ←→ no orphans: chose no orphans (5th role for evidence).

## What the walk-through showed
- A reference is often a reference *for* a project (bagel site → Saju clinic) → needs a "used for → idea" link.
- Finding references needs a picture grid + filters, not just a label.
- "Problem signal" posts fit none of the 4 tiers but drive Rank's proven-spend score → 5th role.
- Bare links with no preview can't be classified → "Needs sorting".
- Own notes / double-click ideas are almost always role = idea.

## Decision
Add **Role** (one per post) beside Type:
| Role | 한국어 | Opens |
|---|---|---|
| reference — Visual & UX reference | 레퍼런스 | Library gallery; "Used for →" link to an idea. No Develop. |
| idea — My idea (original thought) | 내 아이디어 | Develop (as before) |
| model — Business model to adapt | 비즈니스 모델 | Develop, "Adapt it" framework first |
| blueprint — System / operating blueprint | 운영 블루프린트 | Library → Playbooks; "Used for →" link. No Develop. |
| evidence — Problem signal / evidence | 근거·문제 신호 | "Supports →" link to an idea; feeds Rank later. Develop allowed. |
The Capture agent sets Role (+ confidence) in its existing call ($0 extra). User changes are final.
Inbox gets a "Needs sorting" filter (no role, or AI unsure and not confirmed).

## Readiness
| Dimension | Status | Note |
|---|---|---|
| Goal | ✅ | Route by role + findable references |
| Constraints | ✅ | $0, no extra capture taps, Type kept |
| Success | ✅ | New post gets right role untouched; Develop shows only ideas/models (+evidence on request); reference found <10 s |
| Context | ✅ | Built on existing Type/links/tags |

## Open questions
- Should "used for" links show on the Board canvas as arrows? (Built as links, so yes by default.)
- Finer reference filters (layout / color / motion / character) if Aesthetics sub-tags prove too broad.

## Transferable pattern
Separate "what it is" from "what I'll do with it". Mixing the two in one label makes every downstream step
(routing, ranking, finding) worse.

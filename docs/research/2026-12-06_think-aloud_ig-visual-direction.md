# Think-aloud session — using the Board for Instagram visual-direction competitor research
Date: 2026-12-06 · Participant: Diana (owner + real user) · Moderator: Claude (critical UXR + UX design lens)

## Task (her words)
Competitor research for an Instagram feed visual-direction strategy, using the Inspiration Board as the place
to gather and work with inspiration while thinking out loud.

## Context (her answer to "who is it for, what decision?")
- **For:** her own personal-branding Instagram page. Not set yet what exactly she'll do — "I know that I wanna get started."
- **Goal in her words:** "think about my identity as I am putting things together visually." → the visual research *is* the identity work (discovery, not a pick-between-options decision).
- **Audience:** women, early 20s–early 30s.
- **Content pillars she named:** design thoughts · UX research inspirations · her UX POV · cultural/societal insights · storytelling · stretch: resume / job-application experiences.
- **Format:** "sort of professional vlog."
- Session ran by voice (think-aloud), wrapped up by Diana after the saving flow was covered.

## Protocol
- Diana works on her real task and says what she sees, expects, likes, and gets stuck on.
- Moderator asks short, non-leading probes; notes observations vs. her interpretations separately.
- No fixing during the session: problems are logged, then synthesized at the end.

## Log
| # | Where in the app | What she did / said (verbatim where possible) | Moderator note | Tag |
|---|---|---|---|---|
| 1 | Before opening the app | Purpose = personal brand; identity "not set"; wants to start and find it through collecting visuals | Task is open-ended discovery, not convergent. Board today is built for *ideas to develop/rank*, not *a mood/identity collection for one project*. Watch whether she needs a "project/collection" container. | context, goal-ambiguity |
| 2 | Pinterest search "Instagram feed aesthetics" | Started on Pinterest, not Instagram. Two save options: Pinterest's own save vs the Board. | Real browsing happens on Pinterest too; the Board's capture paths were built around Instagram/Threads. | channel |
| 3 | Pinterest pin | Chose Pinterest's save: "I'm on the same page… it's just like one button." Board = copy link → switch → paste. | Native one-click save beats the Board in the moment. Capture cost, not value, decided it. | capture-friction |
| 4 | Board inbox, after paste | "I don't exactly see the image right away. It just comes as a link." | Data shows the image *was* fetched and stored seconds later (pin.it → preview + stored picture). Feedback timing problem: no visual confirmation at save time. Said it didn't hurt trust. | feedback, latency |
| 5 | Why-question after save | "Sort of forced to write it down… I know the importance… but doing it is something I need to push myself to do." Left the why blank on the pin. | Per-item why at capture time fights a browsing ("shopping") mode. Value acknowledged, effort rejected. | why-friction |
| 6 | Mental model | "Shopping" metaphor: "just collecting a bunch of images… shop it." Wants: save first → group by her own taste → think about why at grouping time. | The why belongs to the *group*, not each item. Matches discovery goal (identity emerges from clusters). | mental-model |
| 7 | Keyword bubbles (idea) | Instead of typing why: Board suggests several keyword bubbles; she taps several; can add her own. "Boom boom boom, grab it." | Recognition over recall. Multi-select, AI-suggested, user-editable. | tagging-UX |
| 8 | Trust in suggestions | Wrong/generic bubbles "will put me off." Wants "are these relevant?" check + refresh for a new set. | Suggestion quality is a trust gate; needs a cheap escape hatch (refresh) and a feedback signal. | trust |
| 9 | Fashion-brand save | Wants to know *why* the brand presents itself that way: "I want to be informed… it also makes the app sound smart." Only on demand. | Interpretation is valued but must never slow capture. | interpretation |
| 10 | How to ask | Ask as a question (conversation), in a **separate** space, not on the item. Chat should know both the single item and her whole collection. | Points to the Claude-connector direction: a chat that can read the whole Board. | conversation |
| 11 | Pattern spotting | Wants to be told e.g. "most of these use muted tones": "be aware of the visual bias [I'm] creating." Also wants nudges outside her usual taste. | Reflective mirror + challenger. Strong fit with identity discovery. | reflection |
| 12 | Priority | Of: fast save, keyword bubbles, grouping, chat → "the very first one" (fast save). One tap, no copy-paste. | Capture is the bottleneck; everything else depends on it. | priority |
| 13 | Delight idea | A cute **floating dog buddy** over any page: drag an image onto it to "feed" it, it says "got it," keyword bubbles pop up there; skipping bubbles is fine (tag later). | One-drag capture that never blocks the next grab, with playful feedback. Fixes rows 3, 4 and 5 at once. | delight, capture |
| 14 | Why-question (app + Shortcut), follow-up by voice | "It keeps asking why I saved this… I need to write a complete sentence… it's just hard to describe exactly why." | The why prompt expects a finished sentence, but the reason is often a hunch. Same root as rows 5 and 7. Dog buddy now uses bubbles; the Inbox capture box and iPhone Shortcut still ask for typed sentences. | why-friction |
| 15 | Layout idea (voice) | Wants her layout to read like walking up to a house: "the very first row would be greenery… then the gate, then the door, then the windows, windows, windows." | Organizing by *position in a journey*, not by a written reason. Could be both her IG grid and a Board layout. Shown back as a sketch for her to react to. | layout, mental-model |
| 16 | Flow for designing a website (voice, 12-08) | Two tracks to find visual inspiration: **AI-generated search** (AI searches reference sites like "Referno" — likely Refero) and **her own search journey**. | The Board should hold both: AI-scouted references + her own saves, side by side. | flow, ai-search |
| 17 | AI prompt she'd use | "Design this architecture… build me a beautiful website selling [X]… make it look gorgeous… generate images if you need to." Asked for 2–3 improved versions. | One-shot "make it gorgeous" → generic output. Split into scout → direction → build, so she can pick and the Board keeps the references. | prompting |
| 18 | Where AI scouting lives | "Inside the Board: it searches and drops them in." Voice: AI does "three to five" searches first, then "me… rely on my own intuition, and I think that's where the inspiration board app is gonna play." | AI-found refs must look different from her own picks (her intuition track is the point). Constraint: the free Gemini key can't search the web (tested 11-10) → needs Gemini billing, or Claude (connector) doing the search and dropping results in. | ai-search, constraint |
| 19 | Starting a mood board (voice) | "Starting the mood board, you need to have the keywords… I'm imagining a whiteboard with keywords… you extract from finding directions." | Keywords come first, as the seed of the mood board, on a canvas. Links rows 7 (bubbles) and 16 (AI scouting): the AI's directions produce keywords, keywords organize the board. | mental-model, layout |
| 20 | Where keywords come from (voice) | From **her own branding direction MD file** (tone, personality, purpose, pillars), kept as a separate project file, not inside the board: "really important to have." AI keeps it in mind while searching. Attach it → whiteboard generates "not too many words… by category… like 10 to start"; don't like them → shuffle/refresh for another set. | New object: a **project brief** (brand strategy doc) that grounds both AI search and keyword generation. Same refresh pattern as the dog's bubbles (row 8). | brief, keywords, ai-search |
| 21 | Old keyword sets (voice) | Shuffled-away sets aren't lost: "bucketed to the corner, and you can open the bucket and bring some words in." | Refresh without regret: a keyword bucket/history she can pull from. | keywords, delight |
| 22 | Who uses the keywords | "No, it won't be AI… it will be just for me." | Keywords are HER lens, not a prompt for the AI. AI search is grounded by the brief file; the keyword whiteboard serves her own intuition track. | keywords, roles |
| 23 | How she uses her keywords | "More of the first": keywords stay **in view as a checklist/lens while browsing** ("does this feel quiet? editorial?"), not mainly for sorting saves afterwards. | Her keywords need to travel with her to Pinterest/Instagram, e.g. shown by the dog buddy, and the dog's bubbles could offer HER brief keywords to tap ("which of my words does this match?") beside the AI's. | keywords, capture |
| 24 | Example brief she shared | GiWise brand-strategy MD (client work): platform (purpose, positioning, promise, category), 3 pillars, personality "this, not that", voice rules, **use / avoid word lists**, motif, palette with hex, type, icons, 2 concepts. | (a) Her briefs are already structured: sections map cleanly to keyword categories, and the "not / avoid" lists are as useful as the words to use. (b) **Staleness:** this file's palette (amber + hanji) was replaced on 11-27 by green + persimmon, so a keyword tool must know which brief version is current. (c) **Confidentiality:** client briefs can't go to the free Gemini tier → keyword generation for client projects needs Claude or a paid tier. | brief, risk |
| 25 | Briefs across projects | "One brief per project, switch between them." | Needs a **Project** object: name + brief file + privacy flag (client = no free AI) + its keyword lens + its saves. Switching project swaps the lens, the dog's "collecting for", and the AI's search context. The extension's "Collecting for" field is the seed of this. | projects, brief |
| 26 | Two image sets (voice, 12-08) | "We usually need two sets of images." Set 1 = **mood imagery**: motif, symbol, abstract; "reflects the brand ethos"; nature, bodies, geometric patterns, curated photography chosen to make you feel the brand's adjectives ("soothing, striking, calm, bouncy"). Set 2 not described yet. Framed as both a user flow and a feature. | Mood images are picked by FEELING (adjectives), not by subject. Links to the keyword lens (row 23): the brief's adjectives could drive mood-image search and tagging. | image-sets, mood |
| 27 | Second image set (voice) | Set 2 = **literal imagery**: what the business actually is. "If it's a pizza shop… images of pizzas and people eating pizzas." Also: "what they're selling and people's interactions… object next to it, how people are experiencing it, the settings, environment, lighting… very literal images." | Two lanes per project: **Mood** (picked by adjective) and **Literal** (picked by subject/product). The Board could sort saves into these two lanes, and the dog could ask "mood or literal?" with one tap, or guess it. | image-sets, structure |
| 28 | Order of work (voice) | "Always start with the literal image first. Literal image searching." (Pizza was just an example.) Wants to "think deeply about the workflow design for getting those images." | Literal before mood: the flow starts from the business's real scenes, then mood. Board flow should follow that order. | flow, image-sets |
| 29 | Two sides of literal search | Side 1 = **her own intuition**: she describes the angles that need to be shown, "your own opinion of things." Side 2 = **direct competitors' images**: collect them, then "regenerate images using different image AI studios"; she has prompts for that. | A shot list (her angles) + a competitor reference set → AI image generation. The Board could hold the shot list, the competitor refs and the generated images side by side. Designer caution: use competitor images for angles/composition/lighting, not near-copies (copyright and brand-confusion risk). | flow, ai-image, competitors |
| 30 | Image collection board | No image-generation prompt yet: "It's my first time doing [this]." Wants "an image collection board where… I use my dog… and drop the images." | The dog is her default way in (validates rows 12–13). Needs: a project board with lanes (literal: my angles / competitors / generated; mood), dog drops landing in the right lane, and a starter image-generation prompt since she's new to it. | image-board, capture |
| 31 | Using the GiWise image board (12-08) | "I don't always wanna feed the dog to fill this lane… lots of images on websites are not draggable, they can only be copy and pasted." Asked: "make it that I can paste the images, or drop." | Drag-only capture fails on many sites. Fixed: paste/drop straight into a chosen lane (no dog), dog asks only when no lane is chosen; extension v1.2 adds right-click "Save image to Board" and click-dog-then-⌘V. Fallback for locked sites: ⌃⌘⇧4 screenshot to clipboard. | capture, friction |
| 32 | Generating images (12-08) | Wants to "just paste what I'm trying to get at", click write-a-prompt, get something generated, and "save the past that I tried just as a reference." | Intent-first prompting + try history. Built into the GiWise board: describe (or paste an example image) → Claude writes the prompt → copy/download → generate in Gemini → paste results onto that try. Every try kept. The board can't generate images itself. | ai-image, history |

## Emerging insights
1. **Capture cost decides everything.** In a browsing mood, she picks whatever is one click. The Board lost to Pinterest's native save because it needed copy → switch → paste. She ranked fast saving as the #1 priority.
2. **Browsing is "shopping," not "documenting."** She wants to grab many things fast and make sense of them later. The per-item why-question, valued in theory, becomes homework in practice. The why belongs to the **group**, not each item.
3. **Recognition beats recall for the why.** Tappable, AI-suggested keyword bubbles (multi-select, refreshable, add-your-own) replace typing. Bad suggestions break trust, so a refresh and a "relevant?" check are part of the feature, not extras.
4. **Feedback at the moment of saving matters.** The image arrived seconds later, but at save time she saw a bare link. A visible "got it" moment (the dog!) closes the loop.
5. **Interpretation and reflection are wanted, on demand, as conversation.** "Why does this brand look like this?" and "what's my visual bias?" in a separate chat that knows the item *and* her whole collection. This supports the Claude-connector direction.
6. **Discovery projects need a container.** Personal branding is one project with many saves; today the Board has themes but no "I'm collecting for X right now" mode.

## Candidate changes (to prioritize with Diana)
| Priority | Change | From insight |
|---|---|---|
| P1 | **One-drag/one-tap capture on desktop**: a floating "buddy" (dog) you drop images/links onto, from any site incl. Pinterest; instant "got it" + thumbnail. (First step could be the Chrome extension: right-click image → Save to Board, and drag-onto-toolbar.) | 1, 4 |
| P1 | **Why becomes optional at capture**: no forced prompt; show 3–6 AI keyword bubbles to tap (multi-select, ↻ refresh, + add own); skipping is fine. | 2, 3 |
| P2 | **Group first, then why**: select several saves → make a group → the why-question is asked once, about the group. | 2, 6 |
| P2 | **Collection mode**: "I'm collecting for: Personal brand IG" so every save goes into that project until switched off. | 6 |
| P2 | **Show the picture immediately** (or a placeholder that fills in) after a link save. | 4 |
| P3 | **Ask-about-my-board chat**: explain a brand's choice; name visual patterns/bias; suggest something outside her taste. Best built as the Claude connector. | 5 |
| Parked | **Goal progress count** ("2 of 5 for Instagram feed aesthetics"): Board suggests how many saves are enough to form themes; she can set her own target (e.g. 8). Diana paused this idea mid-thought (voice, after wrap-up). | 6 |
| Watch | Pinterest support (pin.it links worked); Pinterest share on iPhone untested. | 2 |


## Candidate changes
(filled during synthesis)

## Prototype (2026-12-06)
Clickable dog-buddy prototype: `docs/prototypes/dog-buddy.html` (published privately as "Dog Buddy Prototype").
Tests: drag (mouse) or tap-then-tap (touch/keyboard) to feed; "got it" reaction; optional keyword bubbles
(multi-select, ↻ other words keeps picked ones, + my own, Done); skipping = "tag later"; session tray with count.
Sample pins are made up; nothing saves to the real Board. Next: Diana plays with it, then decide what goes into the
Chrome extension for real.

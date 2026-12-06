// KEYWORD AGENT (dog buddy): suggests 6 short words for "why did this catch my eye?", so Diana can tap
// instead of type. One small Gemini call; looks at the saved picture when there is one.
// Picked words become her why + topic tags (she chose them, so they count as hers).
import type { SupabaseClient } from "@supabase/supabase-js";
import { generateJSON, type Part } from "@/lib/ai";
import { runCaptureAgent } from "@/agents/capture/run";

const RULES = `
You suggest quick keyword bubbles for Diana's Inspiration Board. She just saved a visual (often Instagram /
Pinterest aesthetics for her personal brand) and taps the words that describe WHY it caught her eye.
Return exactly 6 short keywords (1–3 words each, lowercase) about what's visually or strategically notable:
palette, layout, typography, mood, format, voice, audience feel. Concrete and specific beats generic:
"beige 9-grid" beats "aesthetic"; "serif quote card" beats "nice design". No hashtags, no emoji.
Use English unless the item itself is in Korean. Never repeat any word from the EXCLUDE list.
`.trim();

export async function suggestKeywords(db: SupabaseClient, itemId: string, exclude: string[] = []) {
  const { data: item } = await db
    .from("items")
    .select("id, title, raw_content, source_url, preview, attachments(storage_path, mime_type, kind, position)")
    .eq("id", itemId)
    .single();
  if (!item) throw new Error("Item not found");
  const preview = item.preview as { title?: string; description?: string } | null;
  const parts: Part[] = [
    {
      text: [
        `NOTE / PAGE TITLE: ${(item.raw_content ?? "").slice(0, 600) || "(none)"}`,
        `LINK: ${item.source_url ?? "(none)"}${preview?.title ? ` — ${preview.title.slice(0, 200)}` : ""}`,
        `EXCLUDE (already shown): ${exclude.join(", ") || "(none)"}`,
      ].join("\n"),
    },
  ];
  const pic = [...(item.attachments ?? [])].sort((a, b) => a.position - b.position).find((a) => a.kind !== "pdf");
  if (pic) {
    const { data: blob } = await db.storage.from("captures").download(pic.storage_path);
    if (blob && blob.size < 6 * 1024 * 1024)
      parts.push({ image: { mimeType: pic.mime_type || blob.type || "image/jpeg", base64: Buffer.from(await blob.arrayBuffer()).toString("base64") } });
  }
  const { data } = await generateJSON<{ keywords: string[] }>({
    system: RULES,
    parts,
    schema: {
      type: "object",
      properties: { keywords: { type: "array", minItems: 6, maxItems: 6, items: { type: "string" } } },
      required: ["keywords"],
    },
  });
  const seen = new Set(exclude.map((w) => w.toLowerCase()));
  return (data.keywords ?? [])
    .map((w) => w.trim().toLowerCase().replace(/^#/, "").slice(0, 30))
    .filter((w) => w && !seen.has(w) && (seen.add(w), true))
    .slice(0, 6);
}

/** Saves the words she tapped: as her why (if she hasn't written one) and as confirmed topic tags. */
export async function saveKeywords(db: SupabaseClient, itemId: string, userId: string, words: string[]) {
  const picked = [...new Set(words.map((w) => w.trim().toLowerCase().slice(0, 30)).filter(Boolean))].slice(0, 12);
  if (!picked.length) return { saved: 0 };
  const { data: item } = await db.from("items").select("why_answer").eq("id", itemId).eq("user_id", userId).single();
  if (!item) throw new Error("Item not found");
  if (!item.why_answer)
    await db.from("items").update({ why_answer: picked.join(" · "), why_answered_at: new Date().toISOString() }).eq("id", itemId);
  for (const name of picked) {
    let { data: tag } = await db.from("tags").select("id").eq("kind", "topic").ilike("name_en", name).or(`user_id.is.null,user_id.eq.${userId}`).limit(1).maybeSingle();
    if (!tag) ({ data: tag } = await db.from("tags").insert({ user_id: userId, name_en: name, kind: "topic" }).select("id").single());
    if (tag)
      await db.from("item_tags").upsert({ item_id: itemId, tag_id: tag.id, origin: "user", confirmed: true, confidence: 1 }, { onConflict: "item_id,tag_id" });
  }
  return { saved: picked.length };
}

/** Re-tag with her picked words as the why (runs in the background). */
export async function retagWithKeywords(db: SupabaseClient, itemId: string) {
  await runCaptureAgent(db, itemId);
}

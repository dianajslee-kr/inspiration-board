// CAPTURE AGENT: runs after an item is saved. Reads it (text + images),
// asks the AI brain, then writes title, summary, tags and image text back.
// Never deletes your own (user) tags; only replaces earlier AI tags.
import type { SupabaseClient } from "@supabase/supabase-js";
import { generateJSON, type Part } from "@/lib/ai";
import { CAPTURE_INSTRUCTIONS } from "./instructions";
import { CAPTURE_SCHEMA, type CaptureResult } from "./schema";

const MAX_IMAGES = 6;
const MAX_IMAGE_BYTES = 7 * 1024 * 1024;

type Tag = { id: string; name_en: string; name_ko: string | null; kind: string; parent_id: string | null };

export async function runCaptureAgent(db: SupabaseClient, itemId: string) {
  const { data: item, error } = await db
    .from("items")
    .select("id, user_id, stage, raw_content, source_url, source_type, source_platform, preview, why_answer, role_confirmed, attachments(id, storage_path, mime_type, kind, position)")
    .eq("id", itemId)
    .single();
  if (error || !item) return { ok: false, error: error?.message ?? "Item not found" };

  try {
    const { data: tagRows } = await db
      .from("tags")
      .select("id, name_en, name_ko, kind, parent_id")
      .or(`user_id.is.null,user_id.eq.${item.user_id}`);
    const tags = (tagRows ?? []) as Tag[];
    const byId = new Map(tags.map((t) => [t.id, t]));
    const lensTop = tags.filter((t) => t.kind === "lens" && !t.parent_id);
    const topics = tags.filter((t) => t.kind === "topic");
    const { data: themeRows } = await db.from("themes").select("id, name").eq("user_id", item.user_id);
    const themes = (themeRows ?? []) as { id: string; name: string }[];
    // Other saves the AI may connect this one to (short list keeps the free call small).
    const { data: otherRows } = await db
      .from("items")
      .select("id, title, summary, role")
      .eq("user_id", item.user_id)
      .neq("id", item.id)
      .neq("stage", "archived")
      .not("title", "is", null)
      .order("created_at", { ascending: false })
      .limit(80);
    const others = (otherRows ?? []) as { id: string; title: string; summary: string | null; role: string | null }[];

    // ---- build what the AI sees ----
    const attachments = [...(item.attachments ?? [])].sort((a, b) => a.position - b.position).slice(0, MAX_IMAGES);
    const parts: Part[] = [];
    const lensList = lensTop
      .map((l) => `- ${l.name_en}: ${tags.filter((t) => t.parent_id === l.id).map((t) => t.name_en).join(" | ")}`)
      .join("\n");
    parts.push({
      text: [
        `NOTE TEXT:\n${item.raw_content ?? "(none)"}`,
        `LINK: ${item.source_url ?? "(none)"}  PLATFORM: ${item.source_platform ?? "(none)"}`,
        `SOURCE TYPE: ${item.source_type ?? "?"}${item.source_type === "my_idea" ? " (Diana typed this idea herself on her board)" : item.source_type === "note" ? " (text Diana pasted or typed)" : ""}`,
        `LINK PREVIEW: ${item.preview ? JSON.stringify(item.preview) : "(none / blocked)"}`,
        `WHY SHE SAVED IT: ${item.why_answer ?? "(not answered yet)"}`,
        `NUMBER OF IMAGES: ${attachments.length}`,
        `ALLOWED LENSES AND SUB-TAGS:\n${lensList}`,
        `EXISTING TOPICS (reuse when possible): ${topics.map((t) => t.name_en).join(", ") || "(none yet)"}`,
        `EXISTING THEMES (reuse exactly when they fit): ${themes.map((t) => t.name).join(" | ") || "(none yet)"}`,
        `HER OTHER SAVED ITEMS (for "related"; use the #number):\n${
          others.map((o, n) => `#${n + 1} [${o.role ?? "?"}] ${o.title}${o.summary ? ` — ${o.summary.slice(0, 120)}` : ""}`).join("\n") || "(none yet)"
        }`,
      ].join("\n\n"),
    });
    for (const [i, a] of attachments.entries()) {
      const { data: blob } = await db.storage.from("captures").download(a.storage_path);
      if (!blob || blob.size > MAX_IMAGE_BYTES) continue;
      const base64 = Buffer.from(await blob.arrayBuffer()).toString("base64");
      parts.push({ text: `IMAGE ${i}:` });
      parts.push({ image: { mimeType: a.mime_type || blob.type || "image/jpeg", base64 } });
    }

    const { data: r, model } = await generateJSON<CaptureResult>({
      system: CAPTURE_INSTRUCTIONS,
      parts,
      schema: CAPTURE_SCHEMA as unknown as Record<string, unknown>,
    });

    // ---- write results ----
    for (const img of r.images ?? []) {
      const a = attachments[img.index];
      if (!a) continue;
      await db
        .from("attachments")
        .update({
          extracted_text: img.extracted_text || null,
          diagram_description: img.diagram_description || null,
          image_description: img.image_description || null,
        })
        .eq("id", a.id);
    }

    const rows: { tag_id: string; confidence: number }[] = [];
    const find = (kind: string, name: string, parentId: string | null = null) =>
      tags.find(
        (t) => t.kind === kind && t.name_en.toLowerCase() === name.toLowerCase() && (t.parent_id ?? null) === parentId,
      );

    const typeTag = find("type", r.type);
    if (typeTag) rows.push({ tag_id: typeTag.id, confidence: r.type_confidence });

    for (const l of (r.lenses ?? []).slice(0, 3)) {
      const lens = find("lens", l.lens);
      if (!lens) continue;
      rows.push({ tag_id: lens.id, confidence: l.confidence });
      for (const s of l.sub_tags ?? []) {
        const sub = find("lens", s, lens.id);
        if (sub) rows.push({ tag_id: sub.id, confidence: l.confidence });
      }
    }

    for (const s of r.signals ?? []) {
      const sig = find("signal", s);
      if (sig) rows.push({ tag_id: sig.id, confidence: 0.7 });
    }

    for (const t of (r.topics ?? []).slice(0, 5)) {
      const name = t.name_en.trim().toLowerCase();
      if (!name) continue;
      let topic = topics.find((x) => x.name_en.toLowerCase() === name);
      if (!topic) {
        const { data: created } = await db
          .from("tags")
          .insert({ user_id: item.user_id, name_en: name, name_ko: t.name_ko || null, kind: "topic" })
          .select("id, name_en, name_ko, kind, parent_id")
          .single();
        if (!created) continue;
        topic = created as Tag;
        topics.push(topic);
        byId.set(topic.id, topic);
      }
      rows.push({ tag_id: topic.id, confidence: t.confidence });
    }

    // Replace previous AI tags, keep anything Diana added or confirmed herself.
    await db.from("item_tags").delete().eq("item_id", item.id).eq("origin", "ai").eq("confirmed", false);
    const { data: kept } = await db.from("item_tags").select("tag_id").eq("item_id", item.id);
    const keptIds = new Set((kept ?? []).map((k) => k.tag_id));
    const unique = [...new Map(rows.map((x) => [x.tag_id, x])).values()].filter((x) => !keptIds.has(x.tag_id));
    if (unique.length) {
      await db.from("item_tags").upsert(
        unique.map((x) => ({
          item_id: item.id,
          tag_id: x.tag_id,
          origin: "ai",
          confidence: Math.max(0, Math.min(1, x.confidence ?? 0.5)),
        })),
        { onConflict: "item_id,tag_id", ignoreDuplicates: true },
      );
    }

    // Themes: replace earlier AI suggestions, keep ones Diana confirmed or added.
    await db.from("item_themes").delete().eq("item_id", item.id).eq("origin", "ai").eq("confirmed", false);
    for (const th of (r.themes ?? []).slice(0, 2)) {
      const name = th.name.trim();
      if (!name) continue;
      let theme = themes.find((x) => x.name.toLowerCase() === name.toLowerCase());
      if (!theme) {
        const { data: created } = await db
          .from("themes")
          .insert({ user_id: item.user_id, name, origin: "ai" })
          .select("id, name")
          .single();
        if (!created) continue;
        theme = created;
        themes.push(created);
      }
      await db
        .from("item_themes")
        .upsert({ item_id: item.id, theme_id: theme.id, origin: "ai" }, { onConflict: "item_id,theme_id", ignoreDuplicates: true });
    }

    // Suggested links (dotted on the Board until Diana accepts). Never re-suggest a pair she dismissed.
    try {
      await db.from("links").delete().eq("from_item_id", item.id).eq("origin", "ai").eq("confirmed", false).eq("dismissed", false);
      const { data: existing } = await db
        .from("links")
        .select("from_item_id, to_item_id")
        .or(`from_item_id.eq.${item.id},to_item_id.eq.${item.id}`);
      const linked = new Set((existing ?? []).map((l) => (l.from_item_id === item.id ? l.to_item_id : l.from_item_id)));
      const rowsToAdd = (r.related ?? [])
        .filter((x) => x.confidence >= 0.6)
        .map((x) => ({ x, target: others[x.ref - 1] }))
        .filter(({ target }) => target && !linked.has(target.id))
        .slice(0, 3)
        .map(({ x, target }) => ({
          user_id: item.user_id,
          from_item_id: item.id,
          to_item_id: target.id,
          label: x.label,
          origin: "ai",
          confirmed: false,
          reason: x.reason.slice(0, 300),
        }));
      if (rowsToAdd.length) await db.from("links").insert(rowsToAdd);
    } catch {
      // links are a bonus; never fail tagging because of them
    }

    await db
      .from("items")
      .update({
        title: r.title?.slice(0, 120) || null,
        summary: r.summary || null,
        language: r.language,
        // Keep the question she already answered; only write a new one if still unanswered.
        ...(item.why_answer ? {} : { why_question: r.why_question || null }),
        why_polished: item.why_answer ? r.why_polished?.trim() || item.why_answer : null,
        // Role: AI sets it until Diana picks one herself.
        ...(item.role_confirmed
          ? {}
          : { role: r.role, role_confidence: Math.max(0, Math.min(1, r.role_confidence ?? 0.5)) }),
        ai_status: "done",
        ai_error: null,
        stage: item.stage === "raw" ? "enriched" : item.stage,
      })
      .eq("id", item.id);

    return { ok: true, model };
  } catch (e) {
    const message = e instanceof Error ? e.message : "AI failed";
    await db.from("items").update({ ai_status: "failed", ai_error: message.slice(0, 500) }).eq("id", item.id);
    return { ok: false, error: message };
  }
}

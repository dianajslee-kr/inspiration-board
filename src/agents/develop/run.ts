// DEVELOP AGENT: single AI calls, run only when Diana presses a button.
//  - draftField: "AI draft" for one field (saved unconfirmed)
//  - askTurn:    "Ask me" for one field (asks a question / turns her answers into the field)
//  - voiceTurn:  Challenger or Expander, one turn of a conversation
import type { SupabaseClient } from "@supabase/supabase-js";
import { generateJSON } from "@/lib/ai";
import { FRAMEWORK_BY_KEY, type Framework, type Field } from "./frameworks";
import {
  ASK_INSTRUCTIONS,
  CHALLENGER_INSTRUCTIONS,
  DRAFT_INSTRUCTIONS,
  EXPANDER_INSTRUCTIONS,
} from "./instructions";

type Msg = { role: "ai" | "me"; content: string };

/** Everything the agent should know about the idea, as plain text. */
async function ideaContext(db: SupabaseClient, itemId: string) {
  const { data: item } = await db
    .from("items")
    .select(
      "id, user_id, title, summary, raw_content, source_url, preview, language, why_answer, why_polished, attachments(extracted_text, image_description), item_tags(tags(name_en, kind)), item_themes(themes(name))",
    )
    .eq("id", itemId)
    .single();
  if (!item) throw new Error("Item not found");
  const { data: devs } = await db
    .from("developments")
    .select("framework_key, field_key, content")
    .eq("item_id", itemId)
    .neq("content", "");
  const { data: allThemes } = await db.from("themes").select("name").eq("user_id", item.user_id);

  const one = <T,>(x: T | T[] | null) => (Array.isArray(x) ? x[0] : x);
  const tags = (item.item_tags ?? []).map((t) => one(t.tags)).filter(Boolean) as { name_en: string; kind: string }[];
  const themes = (item.item_themes ?? []).map((t) => one(t.themes)?.name).filter(Boolean);
  const preview = item.preview as { title?: string; description?: string } | null;

  const written = (devs ?? [])
    .map((d) => {
      const fw = FRAMEWORK_BY_KEY.get(d.framework_key);
      const q = fw?.fields.find((f) => f.key === d.field_key)?.question ?? d.field_key;
      return `- [${fw?.name ?? d.framework_key}] ${q} → ${d.content}`;
    })
    .join("\n");

  const text = [
    `IDEA TITLE: ${item.title ?? "(none)"}`,
    `SUMMARY: ${item.summary ?? "(none)"}`,
    `ORIGINAL NOTE: ${(item.raw_content ?? "").slice(0, 2000) || "(none)"}`,
    `LINK: ${item.source_url ?? "(none)"} ${preview?.title ? `— ${preview.title.slice(0, 300)}` : ""}`,
    `IMAGES: ${(item.attachments ?? []).map((a) => [a.image_description, a.extracted_text].filter(Boolean).join(" / ")).join(" | ").slice(0, 1500) || "(none)"}`,
    `WHY DIANA SAVED IT (her words): ${item.why_answer ?? "(not answered)"}`,
    `TYPE: ${tags.find((t) => t.kind === "type")?.name_en ?? "?"}   LENSES: ${tags.filter((t) => t.kind === "lens").map((t) => t.name_en).join(", ") || "-"}`,
    `THEMES OF THIS IDEA: ${themes.join(", ") || "-"}`,
    `ALL HER THEMES: ${(allThemes ?? []).map((t) => t.name).join(" | ") || "-"}`,
    `ITEM LANGUAGE: ${item.language ?? "?"}`,
    `WHAT SHE HAS DEVELOPED SO FAR:\n${written || "(nothing yet)"}`,
  ].join("\n");
  return { item, text };
}

function fieldOf(frameworkKey: string, fieldKey: string): { fw: Framework; field: Field } {
  const fw = FRAMEWORK_BY_KEY.get(frameworkKey);
  const field = fw?.fields.find((f) => f.key === fieldKey);
  if (!fw || !field) throw new Error("Unknown framework field");
  return { fw, field };
}

const transcript = (msgs: Msg[]) =>
  msgs.map((m) => `${m.role === "ai" ? "AI" : "DIANA"}: ${m.content}`).join("\n") || "(no messages yet)";

export async function draftField(db: SupabaseClient, itemId: string, frameworkKey: string, fieldKey: string) {
  const { fw, field } = fieldOf(frameworkKey, fieldKey);
  const { item, text } = await ideaContext(db, itemId);
  const { data } = await generateJSON<{ content: string }>({
    system: DRAFT_INSTRUCTIONS,
    parts: [{ text: `${text}\n\nFRAMEWORK: ${fw.name}\nFIELD QUESTION: ${field.question}\n${field.help ?? ""}` }],
    schema: { type: "object", properties: { content: { type: "string" } }, required: ["content"] },
  });
  await db.from("developments").upsert(
    {
      user_id: item.user_id,
      item_id: itemId,
      framework_key: frameworkKey,
      field_key: fieldKey,
      content: data.content.trim(),
      origin: "ai",
      confirmed: false,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "item_id,framework_key,field_key" },
  );
  return data.content.trim();
}

export async function askTurn(db: SupabaseClient, itemId: string, frameworkKey: string, fieldKey: string) {
  const { fw, field } = fieldOf(frameworkKey, fieldKey);
  const { item, text } = await ideaContext(db, itemId);
  const { data: rows } = await db
    .from("develop_messages")
    .select("role, content")
    .eq("item_id", itemId)
    .eq("thread", "ask")
    .eq("framework_key", frameworkKey)
    .eq("field_key", fieldKey)
    .order("created_at");
  const msgs = (rows ?? []) as Msg[];
  const answered = msgs.some((m) => m.role === "me");
  const asked = msgs.filter((m) => m.role === "ai").length;

  const { data } = await generateJSON<{ field_text: string; next_question: string }>({
    system: ASK_INSTRUCTIONS,
    parts: [
      {
        text: `${text}\n\nFRAMEWORK: ${fw.name}\nFIELD QUESTION: ${field.question}\n${field.help ?? ""}\n\nQUESTIONS ASKED SO FAR: ${asked} (max 3)\nCONVERSATION FOR THIS FIELD:\n${transcript(msgs)}`,
      },
    ],
    schema: {
      type: "object",
      properties: { field_text: { type: "string" }, next_question: { type: "string" } },
      required: ["field_text", "next_question"],
    },
  });

  if (answered && data.field_text.trim()) {
    await db.from("developments").upsert(
      {
        user_id: item.user_id,
        item_id: itemId,
        framework_key: frameworkKey,
        field_key: fieldKey,
        content: data.field_text.trim(),
        origin: "user", // her words, grammar fixed only
        confirmed: true,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "item_id,framework_key,field_key" },
    );
  }
  const next = asked >= 3 ? "" : data.next_question.trim();
  if (next)
    await db.from("develop_messages").insert({
      user_id: item.user_id,
      item_id: itemId,
      thread: "ask",
      framework_key: frameworkKey,
      field_key: fieldKey,
      role: "ai",
      content: next,
    });
  return { question: next || null, fieldText: answered ? data.field_text.trim() : null };
}

export async function voiceTurn(db: SupabaseClient, itemId: string, voice: "challenger" | "expander") {
  const { item, text } = await ideaContext(db, itemId);
  const { data: rows } = await db
    .from("develop_messages")
    .select("role, content")
    .eq("item_id", itemId)
    .eq("thread", voice)
    .order("created_at");
  const msgs = (rows ?? []).slice(-16) as Msg[];
  const { data } = await generateJSON<{ message: string }>({
    system: voice === "challenger" ? CHALLENGER_INSTRUCTIONS : EXPANDER_INSTRUCTIONS,
    parts: [{ text: `${text}\n\nCONVERSATION SO FAR:\n${transcript(msgs)}\n\nWrite your next turn.` }],
    schema: { type: "object", properties: { message: { type: "string" } }, required: ["message"] },
  });
  const message = data.message.trim();
  await db.from("develop_messages").insert({
    user_id: item.user_id,
    item_id: itemId,
    thread: voice,
    role: "ai",
    content: message,
  });
  return message;
}

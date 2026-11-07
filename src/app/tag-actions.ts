"use server";

// Triage: Diana confirms, fixes or removes the AI's tags.
// Anything she touches becomes origin "user" + confirmed, so re-tagging never overwrites it.
import { createClient } from "@/lib/supabase/server";

export async function confirmAllTags(itemId: string) {
  const supabase = await createClient();
  await supabase.from("item_tags").update({ confirmed: true }).eq("item_id", itemId);
  await supabase.from("item_themes").update({ confirmed: true }).eq("item_id", itemId);
}

export async function confirmTag(itemId: string, tagId: string) {
  const supabase = await createClient();
  await supabase.from("item_tags").update({ confirmed: true }).eq("item_id", itemId).eq("tag_id", tagId);
}

export async function removeTag(itemId: string, tagId: string) {
  const supabase = await createClient();
  // Removing a lens also removes its sub-tags.
  const { data: subs } = await supabase.from("tags").select("id").eq("parent_id", tagId);
  const ids = [tagId, ...(subs ?? []).map((s) => s.id)];
  await supabase.from("item_tags").delete().eq("item_id", itemId).in("tag_id", ids);
}

export async function setType(itemId: string, typeTagId: string) {
  const supabase = await createClient();
  const { data: typeTags } = await supabase.from("tags").select("id").eq("kind", "type");
  await supabase
    .from("item_tags")
    .delete()
    .eq("item_id", itemId)
    .in("tag_id", (typeTags ?? []).map((t) => t.id));
  await supabase
    .from("item_tags")
    .insert({ item_id: itemId, tag_id: typeTagId, origin: "user", confirmed: true, confidence: 1 });
}

export async function addTag(itemId: string, tagId: string) {
  const supabase = await createClient();
  const { data: tag } = await supabase.from("tags").select("id, parent_id").eq("id", tagId).single();
  if (!tag) return;
  const rows = [{ item_id: itemId, tag_id: tag.id, origin: "user", confirmed: true, confidence: 1 }];
  // Adding a sub-tag (e.g. Global · KR) also adds its lens (Global).
  if (tag.parent_id) rows.push({ item_id: itemId, tag_id: tag.parent_id, origin: "user", confirmed: true, confidence: 1 });
  await supabase.from("item_tags").upsert(rows, { onConflict: "item_id,tag_id" });
}

export async function addNewTopic(itemId: string, name: string) {
  const clean = name.trim().toLowerCase().replace(/^#/, "");
  if (!clean) return;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;
  let { data: tag } = await supabase
    .from("tags")
    .select("id")
    .eq("kind", "topic")
    .eq("user_id", user.id)
    .ilike("name_en", clean)
    .maybeSingle();
  if (!tag) {
    const res = await supabase
      .from("tags")
      .insert({ user_id: user.id, name_en: clean, kind: "topic" })
      .select("id")
      .single();
    tag = res.data;
  }
  if (tag) await addTag(itemId, tag.id);
}

export async function setArchived(itemId: string, archived: boolean) {
  const supabase = await createClient();
  await supabase.from("items").update({ stage: archived ? "archived" : "enriched" }).eq("id", itemId);
}

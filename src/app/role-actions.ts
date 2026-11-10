"use server";
// Role triage + linking a reference / blueprint / evidence to an idea.
import { createClient } from "@/lib/supabase/server";
import { ROLES, type Role } from "@/lib/roles";

export async function setRole(itemId: string, role: Role) {
  if (!ROLES.includes(role)) return { ok: false };
  const supabase = await createClient();
  const { error } = await supabase.from("items").update({ role, role_confirmed: true }).eq("id", itemId);
  return { ok: !error };
}

export async function confirmRole(itemId: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("items").update({ role_confirmed: true }).eq("id", itemId);
  return { ok: !error };
}

/** Ideas and models you can attach things to. */
export async function listIdeas(excludeId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("items")
    .select("id, title, raw_content, role")
    .in("role", ["idea", "model"])
    .neq("stage", "archived")
    .neq("id", excludeId)
    .order("created_at", { ascending: false })
    .limit(100);
  return (data ?? []).map((i) => ({ id: i.id, title: i.title || i.raw_content?.slice(0, 60) || "Untitled", role: i.role }));
}

export async function linkToIdea(fromId: string, toId: string, label: "used_for" | "supports") {
  const supabase = await createClient();
  const { error } = await supabase.from("links").insert({ from_item_id: fromId, to_item_id: toId, label });
  return { ok: !error, error: error?.message };
}

export async function unlink(linkId: string) {
  const supabase = await createClient();
  await supabase.from("links").delete().eq("id", linkId);
  return { ok: true };
}

/** AI-suggested link: keep it (confirmed) or dismiss it (never suggested again). */
export async function acceptLink(linkId: string) {
  const supabase = await createClient();
  await supabase.from("links").update({ confirmed: true }).eq("id", linkId);
  return { ok: true };
}

export async function dismissLink(linkId: string) {
  const supabase = await createClient();
  await supabase.from("links").update({ dismissed: true }).eq("id", linkId);
  return { ok: true };
}

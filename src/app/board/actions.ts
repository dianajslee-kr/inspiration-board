"use server";
// Board → Develop: turn a theme group into ONE idea you can develop.
// The new idea lists its members, and each member is linked to it ("supports").
import { after } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { runCaptureAgent } from "@/agents/capture/run";

export async function themeToIdea(themeId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false as const, error: "Not signed in" };
  const { data: theme } = await supabase.from("themes").select("id, name").eq("id", themeId).single();
  if (!theme) return { ok: false as const, error: "Theme not found" };
  const { data: members } = await supabase
    .from("item_themes")
    .select("items(id, title, raw_content, why_answer, stage)")
    .eq("theme_id", themeId);
  const items = (members ?? [])
    .map((m) => (Array.isArray(m.items) ? m.items[0] : m.items))
    .filter((i): i is NonNullable<typeof i> => !!i && i.stage !== "archived");
  if (!items.length) return { ok: false as const, error: "This theme has no notes yet." };

  const lines = items.map((i) => `- ${i.title || i.raw_content?.slice(0, 80) || "Untitled"}${i.why_answer ? ` (why: ${i.why_answer})` : ""}`);
  const { data: idea, error } = await supabase
    .from("items")
    .insert({
      user_id: user.id,
      source_type: "my_idea",
      role: "idea",
      role_confirmed: true,
      stage: "developing",
      title: `Theme: ${theme.name}`,
      raw_content: `An idea built from my theme "${theme.name}" (${items.length} saves):\n${lines.join("\n")}`,
      why_answer: `These ${items.length} saves kept pointing at "${theme.name}".`,
      why_answered_at: new Date().toISOString(),
    })
    .select("id")
    .single();
  if (error || !idea) return { ok: false as const, error: error?.message ?? "Couldn't create the idea" };

  await supabase.from("item_themes").insert({ item_id: idea.id, theme_id: themeId, origin: "user", confirmed: true });
  await supabase
    .from("links")
    .insert(items.map((i) => ({ from_item_id: i.id, to_item_id: idea.id, label: "supports", origin: "user", confirmed: true })));
  // Tag it in the background (one free AI call); the Develop page opens right away.
  after(async () => {
    await runCaptureAgent(await createClient(), idea.id);
  });
  return { ok: true as const, id: idea.id };
}

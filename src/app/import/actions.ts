"use server";
// Bulk import: Instagram saved-posts export + many notes pasted at once.
// Items are saved right away with ai_status "pending"; tagging runs 10 at a time
// ("Tag pending" in the Inbox) so the free Gemini limits are never hit in one go.
import { createClient } from "@/lib/supabase/server";
import { detectCapture } from "@/lib/capture/detect";

export type ImportEntry = { text: string; note?: string; savedAt?: string | null };

const normalize = (u: string) => u.split("?")[0].replace(/\/+$/, "").toLowerCase();

export async function importEntries(kind: "instagram_export" | "bulk_paste", entries: ImportEntry[]) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false as const, error: "Not signed in" };
  const list = entries.filter((e) => e.text?.trim()).slice(0, 500);

  // Skip links you already have.
  const { data: existing } = await supabase.from("items").select("source_url").not("source_url", "is", null).limit(5000);
  const have = new Set((existing ?? []).map((e) => normalize(e.source_url as string)));

  const rows = [];
  let skipped = 0;
  for (const e of list) {
    const f = detectCapture(e.text, 0);
    if (f.source_url) {
      const key = normalize(f.source_url);
      if (have.has(key)) {
        skipped++;
        continue;
      }
      have.add(key);
    }
    rows.push({
      ...f,
      raw_content: [e.text.trim(), e.note?.trim()].filter(Boolean).join("\n") || f.raw_content,
      user_id: user.id,
      imported_from: kind,
      ai_status: "pending",
      ...(e.savedAt ? { created_at: e.savedAt } : {}),
    });
  }
  let added = 0;
  for (let i = 0; i < rows.length; i += 100) {
    const { error, count } = await supabase.from("items").insert(rows.slice(i, i + 100), { count: "exact" });
    if (error) return { ok: false as const, error: error.message, added };
    added += count ?? 0;
  }
  return { ok: true as const, added, skipped };
}

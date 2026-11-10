// Full backup of your board as one JSON file (Settings → Download full backup). Your data only (RLS).
import { createClient } from "@/lib/supabase/server";

const TABLES = [
  "items",
  "attachments",
  "tags",
  "item_tags",
  "themes",
  "item_themes",
  "links",
  "developments",
  "develop_messages",
  "enrichments",
  "competitors",
  "gate_checks",
  "scores",
  "rubric_weights",
  "promoted_briefs",
] as const;

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return new Response("Sign in first", { status: 401 });
  const out: Record<string, unknown> = { exported_at: new Date().toISOString(), note: "Images stay in Supabase Storage; attachments list their paths." };
  for (const t of TABLES) {
    const { data, error } = await supabase.from(t).select("*").limit(10000);
    out[t] = error ? { error: error.message } : data;
  }
  const day = new Date().toISOString().slice(0, 10);
  return new Response(JSON.stringify(out, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="inspiration-board-backup-${day}.json"`,
    },
  });
}

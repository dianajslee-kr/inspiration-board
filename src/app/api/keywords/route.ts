// Dog buddy keyword bubbles. Capture-key auth (same key as /api/capture).
//   POST { id, exclude?: string[] }            → { keywords: string[] }   (suggest / ↻ other words)
//   POST { id, save: string[] }                → { ok, saved }            (the words she tapped)
import { NextResponse, after } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { checkCaptureKey } from "@/lib/capture/auth";
import { retagWithKeywords, saveKeywords, suggestKeywords } from "@/agents/keywords/run";

export async function POST(request: Request) {
  const db = createAdminClient();
  const keyRow = await checkCaptureKey(db, request);
  if (!keyRow) return NextResponse.json({ error: "Missing or invalid capture key" }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  const id = String(body.id ?? "");
  if (!/^[0-9a-f-]{36}$/.test(id)) return NextResponse.json({ error: "Missing item id" }, { status: 400 });
  const { data: own } = await db.from("items").select("id").eq("id", id).eq("user_id", keyRow.user_id).maybeSingle();
  if (!own) return NextResponse.json({ error: "Item not found" }, { status: 404 });
  try {
    if (Array.isArray(body.save)) {
      const r = await saveKeywords(db, id, keyRow.user_id, body.save.map(String));
      if (r.saved) after(() => retagWithKeywords(db, id));
      return NextResponse.json({ ok: true, ...r });
    }
    const exclude = Array.isArray(body.exclude) ? body.exclude.map(String).slice(0, 60) : [];
    return NextResponse.json({ keywords: await suggestKeywords(db, id, exclude) });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return NextResponse.json({ error: /429|quota|rate/i.test(msg) ? "AI is busy, try ↻ in a minute" : msg }, { status: 502 });
  }
}

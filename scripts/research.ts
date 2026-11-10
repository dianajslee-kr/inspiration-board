// Research agent helper for Claude Code (/research-item). Run from the project folder:
//   npx tsx scripts/research.ts queue                 → ideas waiting for research
//   npx tsx scripts/research.ts find <words>          → find an idea by title / note words
//   npx tsx scripts/research.ts prompt <id|next>      → marks it running, prints the full research prompt
//   npx tsx scripts/research.ts save <id> <file.json> → checks the brief against the rules and saves it
//   npx tsx scripts/research.ts fail <id> "<reason>"  → marks the run failed
// <id> can be the first 8 characters of the item id.
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import { buildResearchPrompt } from "@/agents/research/instructions";
import { extractJSON, researchContext, saveBrief } from "@/agents/research/brief";

process.loadEnvFile(".env.local");
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);

async function resolveItem(idOrNext: string) {
  if (idOrNext === "next") {
    const { data } = await db.from("enrichments").select("item_id").eq("status", "queued").order("created_at").limit(1).maybeSingle();
    if (!data) throw new Error("Nothing in the research queue.");
    return data.item_id as string;
  }
  if (idOrNext.length >= 32) return idOrNext;
  const { data } = await db.from("items").select("id").neq("stage", "archived").limit(1000);
  const hit = (data ?? []).filter((i) => i.id.startsWith(idOrNext));
  if (hit.length !== 1) throw new Error(hit.length ? "That id prefix matches several items." : "No item with that id.");
  return hit[0].id as string;
}

async function openRun(itemId: string) {
  const { data: q } = await db
    .from("enrichments")
    .select("id")
    .eq("item_id", itemId)
    .in("status", ["queued", "running"])
    .order("created_at")
    .limit(1)
    .maybeSingle();
  if (q) {
    await db.from("enrichments").update({ status: "running" }).eq("id", q.id);
    return q.id as string;
  }
  const { data: item } = await db.from("items").select("user_id").eq("id", itemId).single();
  const { data } = await db
    .from("enrichments")
    .insert({ item_id: itemId, user_id: item!.user_id, status: "running", trigger: "manual" })
    .select("id")
    .single();
  return data!.id as string;
}

async function main() {
  const [cmd, a, b] = process.argv.slice(2);
  if (cmd === "queue") {
    const { data } = await db
      .from("enrichments")
      .select("item_id, created_at, status, items(title)")
      .in("status", ["queued", "running"])
      .order("created_at");
    if (!data?.length) return console.log("Research queue is empty.");
    for (const r of data) {
      const it = Array.isArray(r.items) ? r.items[0] : r.items;
      console.log(`${r.item_id.slice(0, 8)}  ${r.status.padEnd(7)}  ${it?.title ?? "(untitled)"}`);
    }
    return;
  }
  if (cmd === "find") {
    const words = process.argv.slice(3).join(" ").trim();
    if (!words) throw new Error("Usage: find <words>");
    const { data } = await db
      .from("items")
      .select("id, title, role")
      .neq("stage", "archived")
      .or(`title.ilike.%${words.replace(/[%,()]/g, " ")}%,raw_content.ilike.%${words.replace(/[%,()]/g, " ")}%`)
      .limit(10);
    if (!data?.length) return console.log("No match.");
    for (const r of data) console.log(`${r.id.slice(0, 8)}  ${String(r.role ?? "-").padEnd(9)}  ${r.title ?? "(untitled)"}`);
    return;
  }
  if (cmd === "prompt") {
    const itemId = await resolveItem(a ?? "next");
    const { text } = await researchContext(db, itemId);
    const runId = await openRun(itemId);
    console.log(`ITEM ID: ${itemId}\nRUN ID: ${runId}\n`);
    console.log(buildResearchPrompt(text, "agent"));
    console.log(`\nSAVE WITH: npx tsx scripts/research.ts save ${itemId.slice(0, 8)} <path-to-brief.json>`);
    return;
  }
  if (cmd === "save") {
    if (!a || !b) throw new Error("Usage: save <id> <file.json>");
    const itemId = await resolveItem(a);
    const raw = extractJSON(readFileSync(b, "utf8"));
    const { item, previousId } = await researchContext(db, itemId);
    const runId = await openRun(itemId);
    const { notes, brief } = await saveBrief(db, {
      itemId,
      userId: item.user_id,
      raw,
      ranWith: "Claude Code",
      enrichmentId: runId,
      previousId: previousId && previousId !== runId ? previousId : null,
    });
    const points = Object.values(brief.sections).flat();
    console.log(
      `Saved ✓  verdict: ${brief.verdict ?? "-"} · ${points.length} points (${points.filter((p) => p.inference).length} AI inference) · ${brief.sources.length} sources · ${brief.competitors.length} competitors`,
    );
    for (const n of notes) console.log(`  note: ${n}`);
    return;
  }
  if (cmd === "fail") {
    const itemId = await resolveItem(a);
    await db.from("enrichments").update({ status: "failed", error: (b ?? "failed").slice(0, 500) }).eq("item_id", itemId).eq("status", "running");
    return console.log("Marked failed.");
  }
  console.log("Commands: queue | find <words> | prompt <id|next> | save <id> <file.json> | fail <id> <reason>");
}

main().catch((e) => {
  console.error("Error:", e instanceof Error ? e.message : e);
  process.exit(1);
});

"use server";
// Develop buttons → these run on the server with your sign-in.
import { createClient } from "@/lib/supabase/server";
import { askTurn, draftField, voiceTurn } from "@/agents/develop/run";
import { FRAMEWORK_BY_KEY } from "@/agents/develop/frameworks";

type Result<T = unknown> = { ok: true; data?: T } | { ok: false; error: string };

const fail = (e: unknown): { ok: false; error: string } => {
  const msg = e instanceof Error ? e.message : String(e);
  return { ok: false, error: /429|quota|rate/i.test(msg) ? "AI is busy (free daily limit). Try again in a minute." : msg };
};

function checkField(frameworkKey: string, fieldKey: string) {
  if (!FRAMEWORK_BY_KEY.get(frameworkKey)?.fields.some((f) => f.key === fieldKey)) throw new Error("Unknown field");
}

/** First time you work on an idea, it moves to the "developing" stage. */
async function markDeveloping(supabase: Awaited<ReturnType<typeof createClient>>, itemId: string) {
  await supabase.from("items").update({ stage: "developing" }).eq("id", itemId).in("stage", ["raw", "enriched"]);
}

export async function saveField(itemId: string, frameworkKey: string, fieldKey: string, content: string): Promise<Result> {
  try {
    checkField(frameworkKey, fieldKey);
    const supabase = await createClient();
    const { data: prev } = await supabase
      .from("developments")
      .select("origin")
      .eq("item_id", itemId)
      .eq("framework_key", frameworkKey)
      .eq("field_key", fieldKey)
      .maybeSingle();
    const origin = prev && prev.origin !== "user" ? "ai_edited" : "user";
    const { error } = await supabase.from("developments").upsert(
      {
        item_id: itemId,
        framework_key: frameworkKey,
        field_key: fieldKey,
        content: content.trim(),
        origin,
        confirmed: true,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "item_id,framework_key,field_key" },
    );
    if (error) throw new Error(error.message);
    await markDeveloping(supabase, itemId);
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function acceptField(itemId: string, frameworkKey: string, fieldKey: string): Promise<Result> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("developments")
    .update({ confirmed: true })
    .eq("item_id", itemId)
    .eq("framework_key", frameworkKey)
    .eq("field_key", fieldKey);
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function aiDraft(itemId: string, frameworkKey: string, fieldKey: string): Promise<Result<string>> {
  try {
    checkField(frameworkKey, fieldKey);
    const supabase = await createClient();
    const content = await draftField(supabase, itemId, frameworkKey, fieldKey);
    await markDeveloping(supabase, itemId);
    return { ok: true, data: content };
  } catch (e) {
    return fail(e);
  }
}

/** "Ask me": answer = null starts it; otherwise saves your answer and gets the next step. */
export async function askMe(
  itemId: string,
  frameworkKey: string,
  fieldKey: string,
  answer: string | null,
): Promise<Result<{ question: string | null; fieldText: string | null }>> {
  try {
    checkField(frameworkKey, fieldKey);
    const supabase = await createClient();
    if (answer?.trim())
      await supabase.from("develop_messages").insert({
        item_id: itemId,
        thread: "ask",
        framework_key: frameworkKey,
        field_key: fieldKey,
        role: "me",
        content: answer.trim(),
      });
    const r = await askTurn(supabase, itemId, frameworkKey, fieldKey);
    await markDeveloping(supabase, itemId);
    return { ok: true, data: r };
  } catch (e) {
    return fail(e);
  }
}

export async function endAsk(itemId: string, frameworkKey: string, fieldKey: string): Promise<Result> {
  const supabase = await createClient();
  await supabase
    .from("develop_messages")
    .delete()
    .eq("item_id", itemId)
    .eq("thread", "ask")
    .eq("framework_key", frameworkKey)
    .eq("field_key", fieldKey);
  return { ok: true };
}

/** Challenger / Expander: reply = null asks for the next point. */
export async function voice(itemId: string, which: "challenger" | "expander", reply: string | null): Promise<Result<string>> {
  try {
    if (which !== "challenger" && which !== "expander") throw new Error("Unknown voice");
    const supabase = await createClient();
    if (reply?.trim())
      await supabase.from("develop_messages").insert({ item_id: itemId, thread: which, role: "me", content: reply.trim() });
    const message = await voiceTurn(supabase, itemId, which);
    await markDeveloping(supabase, itemId);
    return { ok: true, data: message };
  } catch (e) {
    return fail(e);
  }
}

export async function clearVoice(itemId: string, which: "challenger" | "expander"): Promise<Result> {
  const supabase = await createClient();
  await supabase.from("develop_messages").delete().eq("item_id", itemId).eq("thread", which);
  return { ok: true };
}

export async function saveConviction(
  itemId: string,
  excitement: number | null,
  worthIt: "yes" | "not_yet" | "no" | null,
): Promise<Result> {
  if (excitement !== null && !(excitement >= 1 && excitement <= 5)) return { ok: false, error: "1–5 only" };
  const supabase = await createClient();
  const { error } = await supabase
    .from("items")
    .update({
      conviction_excitement: excitement,
      conviction_worth_it: worthIt,
      conviction_rated_at: new Date().toISOString(),
    })
    .eq("id", itemId);
  return error ? { ok: false, error: error.message } : { ok: true };
}

"use client";
// Research buttons: queue for Claude Code · copy prompt for a chat app · paste the result back · rate sections.
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { cancelResearch, getResearchPrompt, queueResearch, rateSection, savePastedBrief } from "@/app/research/actions";

export function ResearchControls({
  itemId,
  status,
  lastRun,
  stale,
}: {
  itemId: string;
  status: "queued" | "running" | "failed" | null;
  lastRun: string | null;
  stale: boolean; // last run older than 30 days (worked out on the server)
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [copied, setCopied] = useState(false);
  const [paste, setPaste] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const copyPrompt = () =>
    start(async () => {
      const prompt = await getResearchPrompt(itemId);
      await navigator.clipboard.writeText(prompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 4000);
    });

  const save = () =>
    start(async () => {
      const r = await savePastedBrief(itemId, paste ?? "");
      if (r.ok) {
        setPaste(null);
        setMsg({ ok: true, text: r.notes.length ? `Saved ✓ — ${r.notes.join(" ")}` : "Saved ✓" });
        router.refresh();
      } else setMsg({ ok: false, text: r.error });
    });

  return (
    <div className={`rounded-xl border border-stone-200 bg-white p-3 text-sm ${pending ? "opacity-70" : ""}`}>
      <div className="flex flex-wrap items-center gap-2">
        {status === "queued" || status === "running" ? (
          <>
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-800">
              {status === "queued" ? "In the research queue" : "Researching…"}
            </span>
            <button onClick={() => start(async () => { await cancelResearch(itemId); router.refresh(); })} className="text-xs text-stone-400 hover:text-red-600">
              Cancel
            </button>
          </>
        ) : (
          <button
            onClick={() => start(async () => { await queueResearch(itemId); router.refresh(); })}
            className="rounded-lg bg-stone-900 px-3 py-1.5 text-white"
          >
            {lastRun ? (stale ? `Refresh research (last run ${lastRun.slice(0, 10)})` : "Research again") : "🔎 Research this"}
          </button>
        )}
        {status === "failed" && <span className="text-xs text-red-600">Last run failed.</span>}
        <button onClick={copyPrompt} className="text-xs text-stone-500 hover:text-stone-900">
          {copied ? "Copied ✓ paste it into Gemini / any chat" : "Copy research prompt"}
        </button>
        <button onClick={() => setPaste(paste === null ? "" : null)} className="text-xs text-stone-500 hover:text-stone-900">
          Paste result
        </button>
      </div>
      {(status === "queued" || status === "running") && (
        <p className="mt-2 text-xs text-stone-500">
          On your laptop, open Claude Code and type <code className="rounded bg-stone-100 px-1">/research-item</code>. It researches everything in the queue and saves the brief here.
        </p>
      )}
      {paste !== null && (
        <div className="mt-2 flex flex-col gap-2">
          <textarea
            value={paste}
            onChange={(e) => setPaste(e.target.value)}
            rows={6}
            placeholder="Paste the chat's whole answer (the JSON code block)…"
            className="w-full rounded-lg border border-stone-200 bg-stone-50 px-2 py-1 font-mono text-xs outline-none focus:bg-white"
          />
          <button onClick={save} disabled={!paste.trim()} className="self-start rounded-lg bg-stone-900 px-3 py-1 text-xs text-white disabled:opacity-40">
            Check & save
          </button>
        </div>
      )}
      {msg && <p className={`mt-2 text-xs ${msg.ok ? "text-emerald-700" : "text-red-600"}`}>{msg.text}</p>}
    </div>
  );
}

export function RateSection({ enrichmentId, section, rating }: { enrichmentId: string; section: string; rating: string | null }) {
  const router = useRouter();
  const [cur, setCur] = useState(rating);
  const set = async (r: "up" | "down") => {
    const next = cur === r ? null : r;
    setCur(next);
    await rateSection(enrichmentId, section, next);
    router.refresh();
  };
  return (
    <span className="ml-auto flex gap-1 text-xs">
      <button onClick={() => set("up")} className={`rounded px-1 ${cur === "up" ? "bg-emerald-100" : "opacity-40 hover:opacity-100"}`} title="Useful">
        👍
      </button>
      <button onClick={() => set("down")} className={`rounded px-1 ${cur === "down" ? "bg-red-100" : "opacity-40 hover:opacity-100"}`} title="Not useful / wrong">
        👎
      </button>
    </span>
  );
}

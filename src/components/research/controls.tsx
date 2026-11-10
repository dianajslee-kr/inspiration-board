"use client";
// Research with the Gemini app ($0, Gemini Plus): ① copy prompt + open Gemini → ② copy "make it JSON" → ③ paste back.
// The prompt is built on the server and passed in, so copying works in one tap (iPhone blocks slow copies).
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { rateSection, savePastedBrief } from "@/app/research/actions";
import { JSON_FOLLOW_UP } from "@/agents/research/instructions";

const GEMINI_URL = "https://gemini.google.com/app";

export function ResearchControls({
  itemId,
  prompt,
  lastRun,
  stale,
}: {
  itemId: string;
  prompt: string;
  lastRun: string | null;
  stale: boolean; // last run older than 30 days (worked out on the server)
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [paste, setPaste] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [open, setOpen] = useState(!lastRun);

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      return false;
    }
  };

  const stepOne = async () => {
    const ok = await copy(prompt);
    window.open(GEMINI_URL, "_blank", "noopener");
    setStep(1);
    if (!ok) setMsg({ ok: false, text: "Couldn't copy automatically. Use the 'Show prompt' link and copy it by hand." });
  };

  const save = () =>
    start(async () => {
      const r = await savePastedBrief(itemId, paste);
      if (r.ok) {
        setPaste("");
        setStep(0);
        setOpen(false);
        setMsg({ ok: true, text: r.notes.length ? `Saved ✓  Checks: ${r.notes.join(" ")}` : "Saved ✓" });
        router.refresh();
      } else setMsg({ ok: false, text: r.error });
    });

  if (!open)
    return (
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <button onClick={() => setOpen(true)} className="rounded-lg bg-stone-900 px-3 py-1.5 text-white">
          {stale ? `Refresh research (last run ${lastRun?.slice(0, 10)})` : "Research again"}
        </button>
        {msg && <span className={`text-xs ${msg.ok ? "text-emerald-700" : "text-red-600"}`}>{msg.text}</span>}
      </div>
    );

  const stepClass = (n: number) =>
    `flex items-start gap-2 rounded-lg p-2 ${step >= n ? "bg-stone-50" : ""}`;

  return (
    <div className={`rounded-xl border border-stone-200 bg-white p-3 text-sm ${pending ? "opacity-70" : ""}`}>
      <p className="mb-2 font-medium text-stone-900">🔎 Research with Gemini</p>
      <ol className="flex flex-col gap-1">
        <li className={stepClass(0)}>
          <span className="w-5 shrink-0 font-semibold text-stone-400">1</span>
          <div className="flex-1">
            <button onClick={stepOne} className="rounded-lg bg-stone-900 px-3 py-1.5 text-white">
              {step >= 1 ? "Copied ✓ — copy again & open Gemini" : "Copy prompt & open Gemini"}
            </button>
            <p className="mt-1 text-xs text-stone-500">
              In Gemini, pick <b>Deep Research</b> from the tools, paste, and send. Approve its research plan.
            </p>
            <details className="mt-1 text-xs text-stone-400">
              <summary className="cursor-pointer">Show prompt</summary>
              <textarea readOnly value={prompt} rows={6} className="mt-1 w-full rounded border border-stone-200 p-1 font-mono text-[11px]" />
            </details>
          </div>
        </li>
        <li className={stepClass(1)}>
          <span className="w-5 shrink-0 font-semibold text-stone-400">2</span>
          <div className="flex-1">
            <button
              onClick={async () => {
                await copy(JSON_FOLLOW_UP);
                setStep(2);
              }}
              className="rounded-lg border border-stone-300 px-3 py-1.5 text-stone-800 hover:bg-stone-100"
            >
              {step >= 2 ? "Copied ✓" : "Copy the “make it JSON” message"}
            </button>
            <p className="mt-1 text-xs text-stone-500">
              When the report is done, send this message in the same Gemini chat. Then copy Gemini&apos;s whole reply.
            </p>
          </div>
        </li>
        <li className={stepClass(2)}>
          <span className="w-5 shrink-0 font-semibold text-stone-400">3</span>
          <div className="flex flex-1 flex-col gap-2">
            <textarea
              value={paste}
              onChange={(e) => setPaste(e.target.value)}
              rows={4}
              placeholder="Paste Gemini's reply here (the JSON code block)…"
              className="w-full rounded-lg border border-stone-200 bg-white px-2 py-1 font-mono text-xs outline-none focus:border-stone-400"
            />
            <div className="flex items-center gap-3">
              <button onClick={save} disabled={!paste.trim() || pending} className="rounded-lg bg-stone-900 px-3 py-1.5 text-white disabled:opacity-40">
                {pending ? "Checking…" : "Check & save"}
              </button>
              {lastRun && (
                <button onClick={() => setOpen(false)} className="text-xs text-stone-400 hover:text-stone-700">
                  Cancel
                </button>
              )}
            </div>
          </div>
        </li>
      </ol>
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

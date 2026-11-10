"use client";
// Edit the money-rubric weights (percent). Saved per account; the leaderboard re-sorts.
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CRITERIA, DEFAULT_WEIGHTS, type Criterion, type Weights } from "@/lib/rank";
import { saveWeights } from "@/app/rank/actions";

export function WeightsEditor({ weights }: { weights: Weights }) {
  const router = useRouter();
  const [w, setW] = useState<Weights>(weights);
  const [pending, start] = useTransition();
  const [saved, setSaved] = useState(false);
  const total = Object.values(w).reduce((a, b) => a + Number(b || 0), 0);

  return (
    <details className="rounded-xl border border-stone-200 bg-white p-3 text-sm">
      <summary className="cursor-pointer font-medium text-stone-900">Weights</summary>
      <div className="mt-2 flex flex-col gap-1.5">
        {(Object.keys(CRITERIA) as Criterion[]).map((k) => (
          <label key={k} className="flex items-center gap-2">
            <span className="flex-1 text-stone-700">{CRITERIA[k].label}</span>
            <input
              type="number"
              min={0}
              max={100}
              value={w[k]}
              onChange={(e) => {
                setSaved(false);
                setW({ ...w, [k]: Number(e.target.value) });
              }}
              className="w-16 rounded border border-stone-200 px-1 py-0.5 text-right"
            />
            <span className="text-stone-400">%</span>
          </label>
        ))}
        <p className={`text-xs ${total === 100 ? "text-stone-400" : "text-amber-700"}`}>
          Total {total}%{total !== 100 && " (doesn't have to be 100; the score is a weighted average)"}
        </p>
        <div className="flex gap-3 text-xs">
          <button
            onClick={() =>
              start(async () => {
                await saveWeights(w);
                setSaved(true);
                router.refresh();
              })
            }
            className="rounded-lg bg-stone-900 px-3 py-1 text-white"
          >
            {pending ? "Saving…" : saved ? "Saved ✓" : "Save weights"}
          </button>
          <button onClick={() => setW(DEFAULT_WEIGHTS)} className="text-stone-400 hover:text-stone-800">
            Reset to 30/25/20/15/10
          </button>
        </div>
      </div>
    </details>
  );
}

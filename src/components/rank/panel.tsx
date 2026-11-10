"use client";
// Rank one idea: hard gates → money rubric → lenses → score, with conviction shown beside it (never merged).
// Then Promote (1-page brief) or Pass (one line why).
import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CRITERIA, GATES, LENSES, type Criterion, type Gate, type LensKey, type Weights } from "@/lib/rank";
import type { RankRow } from "@/lib/rank-data";
import { aiDraftBrief, aiSuggest, passOn, promote, setGate, setScore, unpromote } from "@/app/rank/actions";

type BriefFields = {
  problem: string;
  observation: string;
  why_me: string;
  riskiest_assumption: string;
  kill_finding: string;
  cheapest_next_step: string;
};
export type PromotedBrief = BriefFields & { id: string; promoted_at: string; notion_page_url: string | null };

const BRIEF_FIELDS: { key: keyof BriefFields; label: string; help: string }[] = [
  { key: "problem", label: "1. Problem", help: "Who has it, what hurts." },
  { key: "observation", label: "Real observation", help: "At least one quote, post or behavior you actually saw." },
  { key: "why_me", label: "2. Why me", help: "Which gates and lenses it passes, and why." },
  { key: "riskiest_assumption", label: "3. Riskiest assumption", help: "What must be true." },
  { key: "kill_finding", label: "What would kill it", help: "The finding that makes you drop it." },
  { key: "cheapest_next_step", label: "4. Cheapest next step", help: "The first discovery activity: who, how many, how." },
];

const WORTH: Record<string, string> = { yes: "Worth testing", not_yet: "Not yet", no: "No" };
const TONE: Record<string, string> = {
  emerald: "bg-emerald-50 text-emerald-800",
  amber: "bg-amber-50 text-amber-800",
  sky: "bg-sky-50 text-sky-800",
  stone: "bg-stone-100 text-stone-600",
};

export function RankPanel({ row, weights, brief }: { row: RankRow; weights: Weights; brief: PromotedBrief | null }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, done?: string) =>
    start(async () => {
      setError(null);
      const r = await fn();
      if (!r.ok) setError(r.error ?? "Something went wrong");
      else if (done) setInfo(done);
      router.refresh();
    });

  const promoted = row.stage === "promoted" && brief;

  return (
    <div className={`flex flex-col gap-4 ${pending ? "opacity-80" : ""}`}>
      {/* Score + conviction side by side */}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-stone-200 bg-white p-4">
          <p className="text-xs text-stone-400">Money score</p>
          <p className="text-3xl font-semibold text-stone-900">
            {row.score.score ?? "—"}
            <span className="text-base font-normal text-stone-400">/100</span>
          </p>
          <p className="text-xs text-stone-500">
            {row.score.scored}/5 criteria scored{row.score.bonus ? ` · +${row.score.bonus} from lenses` : ""}
            {!row.score.complete && row.score.scored > 0 && " · partial"}
          </p>
          {row.decay.points > 0 && (
            <p className="mt-1 text-xs text-amber-700">
              −{row.decay.points} decay: no new evidence for {Math.floor(row.decay.days / 7)} weeks. Add a score, a supporting post or research to reset it.
            </p>
          )}
          <p className={`mt-2 text-xs ${row.gatesPassed ? "text-emerald-700" : "text-stone-500"}`}>
            {row.gatesPassed ? "✓ Both hard gates pass" : "Hard gates not both passed: can't be promoted yet"}
          </p>
        </div>
        <div className="rounded-xl border border-stone-200 bg-white p-4">
          <p className="text-xs text-stone-400">Conviction (your gut, kept separate)</p>
          <p className="text-lg text-stone-900">
            {row.excitement ? "★".repeat(row.excitement) + "☆".repeat(5 - row.excitement) : "Not rated"}
            {row.worthIt && <span className="ml-2 text-sm text-stone-500">{WORTH[row.worthIt]}</span>}
          </p>
          <p className="text-xs text-stone-500">
            Evidence: {row.evidence ?? "none yet"}
            {row.verdict && ` · research: ${row.verdict.replace(/_/g, " ")}`}
            {row.supportLinks > 0 && ` · ${row.supportLinks} supporting post${row.supportLinks > 1 ? "s" : ""}`}
          </p>
          {row.quadrant && <p className={`mt-2 inline-block rounded-full px-2 py-0.5 text-xs ${TONE[row.quadrant.tone]}`}>{row.quadrant.label}</p>}
          <p className="mt-1 text-xs">
            <Link href={`/develop/${row.id}`} className="text-stone-400 hover:text-stone-800">Change conviction in Develop →</Link>
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 text-sm">
        <button
          onClick={() => run(async () => {
            const r = await aiSuggest(row.id);
            return r.ok ? { ok: true } : r;
          }, "AI suggestions added below. Accept or change each one.")}
          disabled={pending || !!promoted}
          className="rounded-lg border border-violet-300 px-3 py-1.5 text-violet-800 hover:bg-violet-50 disabled:opacity-40"
        >
          {pending ? "Working…" : "✨ AI suggest gates & scores"}
        </button>
        <Link href={`/research/${row.id}`} className="text-stone-500 hover:text-stone-900">🔎 Research{row.verdict ? " ✓" : ""}</Link>
        {info && <span className="text-xs text-violet-700">{info}</span>}
        {error && <span className="text-xs text-red-600">{error}</span>}
      </div>

      {/* Hard gates */}
      <section className="rounded-xl border border-stone-200 bg-white p-3">
        <h2 className="text-sm font-semibold text-stone-900">1 · Hard gates <span className="font-normal text-stone-400">both must pass to promote</span></h2>
        {(Object.keys(GATES) as Gate[]).map((g) => (
          <GateRow
            key={g}
            gate={g}
            current={row.gates[g] ?? null}
            suggestion={row.gateSuggestions[g] ?? null}
            disabled={!!promoted}
            onSet={(passed, note) => run(() => setGate(row.id, g, passed, note))}
          />
        ))}
      </section>

      {/* Money rubric */}
      <section className="rounded-xl border border-stone-200 bg-white p-3">
        <h2 className="text-sm font-semibold text-stone-900">2 · Money rubric <span className="font-normal text-stone-400">1–5 each</span></h2>
        {(Object.keys(CRITERIA) as Criterion[]).map((k) => (
          <ScoreRow
            key={k}
            label={CRITERIA[k].q}
            weight={weights[k]}
            value={row.scores[k] ?? null}
            note={row.notes[k] ?? ""}
            suggestion={row.suggestions[k] ?? null}
            disabled={!!promoted}
            onSet={(v, note) => run(() => setScore(row.id, k, v, note))}
          />
        ))}
      </section>

      {/* Lenses */}
      <section className="rounded-xl border border-stone-200 bg-white p-3">
        <h2 className="text-sm font-semibold text-stone-900">3 · Lenses <span className="font-normal text-stone-400">add up to +5 each, never block</span></h2>
        {(Object.keys(LENSES) as LensKey[]).map((k) => (
          <ScoreRow
            key={k}
            label={LENSES[k].q}
            value={row.scores[k] ?? null}
            note={row.notes[k] ?? ""}
            suggestion={row.suggestions[k] ?? null}
            disabled={!!promoted}
            onSet={(v, note) => run(() => setScore(row.id, k, v, note))}
          />
        ))}
      </section>

      {row.history.filter((h) => h.origin === "user").length > 1 && (
        <details className="rounded-xl border border-stone-200 bg-white p-3 text-xs text-stone-600">
          <summary className="cursor-pointer text-sm font-semibold text-stone-900">Score history</summary>
          <ul className="mt-2 flex flex-col gap-0.5">
            {row.history
              .filter((h) => h.origin === "user")
              .map((h, i) => (
                <li key={i}>
                  {h.scored_at.slice(0, 10)} · {(CRITERIA as Record<string, { label: string }>)[h.criterion]?.label ?? (LENSES as Record<string, { label: string }>)[h.criterion]?.label} → {h.value}/5
                  {h.note && <span className="text-stone-400"> · {h.note}</span>}
                </li>
              ))}
          </ul>
        </details>
      )}

      {promoted ? (
        <PromotedView brief={brief} itemId={row.id} onReopen={() => run(() => unpromote(row.id))} />
      ) : (
        <PromoteOrPass row={row} run={run} />
      )}
    </div>
  );
}

function GateRow({
  gate,
  current,
  suggestion,
  disabled,
  onSet,
}: {
  gate: Gate;
  current: { passed: boolean; note: string | null } | null;
  suggestion: { passed: boolean; note: string | null } | null;
  disabled: boolean;
  onSet: (passed: boolean, note: string | null) => void;
}) {
  const [note, setNote] = useState(current?.note ?? "");
  return (
    <div className="border-t border-stone-100 py-2 first-of-type:border-0">
      <div className="flex flex-wrap items-center gap-2">
        <p className="min-w-0 flex-1 text-sm text-stone-800">
          <b>{GATES[gate].label}:</b> {GATES[gate].q}
        </p>
        {[true, false].map((p) => (
          <button
            key={String(p)}
            disabled={disabled}
            onClick={() => onSet(p, note)}
            className={`rounded-lg px-3 py-1 text-sm ${
              current?.passed === p ? (p ? "bg-emerald-600 text-white" : "bg-red-600 text-white") : "bg-stone-100 text-stone-600"
            }`}
          >
            {p ? "Yes" : "No"}
          </button>
        ))}
      </div>
      <input
        value={note}
        disabled={disabled}
        onChange={(e) => setNote(e.target.value)}
        onBlur={() => current && note !== (current.note ?? "") && onSet(current.passed, note)}
        placeholder="Why? (one line)"
        className="mt-1 w-full rounded-lg border border-stone-200 bg-stone-50 px-2 py-1 text-xs outline-none focus:bg-white"
      />
      {suggestion && !disabled && (
        <p className="mt-1 text-xs text-violet-700">
          AI suggests <b>{suggestion.passed ? "Yes" : "No"}</b>: {suggestion.note}{" "}
          <button
            onClick={() => {
              setNote(suggestion.note ?? "");
              onSet(suggestion.passed, suggestion.note);
            }}
            className="underline"
          >
            Accept
          </button>
        </p>
      )}
    </div>
  );
}

function ScoreRow({
  label,
  weight,
  value,
  note,
  suggestion,
  disabled,
  onSet,
}: {
  label: string;
  weight?: number;
  value: number | null;
  note: string;
  suggestion: { value: number; note: string; from: "research" | "ai" } | null;
  disabled: boolean;
  onSet: (v: number, note: string | null) => void;
}) {
  const [n, setN] = useState(note);
  return (
    <div className="border-t border-stone-100 py-2 first-of-type:border-0">
      <div className="flex flex-wrap items-center gap-2">
        <p className="min-w-0 flex-1 text-sm text-stone-800">
          {label}
          {weight != null && <span className="ml-1 text-xs text-stone-400">{weight}%</span>}
        </p>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((v) => (
            <button
              key={v}
              disabled={disabled}
              onClick={() => onSet(v, n)}
              className={`h-7 w-7 rounded-lg text-sm ${value === v ? "bg-stone-900 text-white" : "bg-stone-100 text-stone-600 hover:bg-stone-200"}`}
            >
              {v}
            </button>
          ))}
        </div>
      </div>
      <input
        value={n}
        disabled={disabled}
        onChange={(e) => setN(e.target.value)}
        onBlur={() => value && n !== note && onSet(value, n)}
        placeholder="Note (optional)"
        className="mt-1 w-full rounded-lg border border-stone-200 bg-stone-50 px-2 py-1 text-xs outline-none focus:bg-white"
      />
      {suggestion && !disabled && (
        <p className="mt-1 text-xs text-violet-700">
          {suggestion.from === "research" ? "Research suggests" : "AI suggests"} <b>{suggestion.value}</b>: {suggestion.note}{" "}
          <button
            onClick={() => {
              setN(suggestion.note);
              onSet(suggestion.value, suggestion.note);
            }}
            className="underline"
          >
            Use
          </button>
        </p>
      )}
    </div>
  );
}

function PromoteOrPass({
  row,
  run,
}: {
  row: RankRow;
  run: (fn: () => Promise<{ ok: boolean; error?: string }>, done?: string) => void;
}) {
  const [mode, setMode] = useState<null | "promote" | "pass">(null);
  const [fields, setFields] = useState<BriefFields>({
    problem: "",
    observation: "",
    why_me: "",
    riskiest_assumption: "",
    kill_finding: "",
    cheapest_next_step: "",
  });
  const [reason, setReason] = useState(row.notPromotedReason ?? "");
  const [drafting, setDrafting] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  return (
    <section className="rounded-xl border border-stone-200 bg-white p-3">
      <h2 className="text-sm font-semibold text-stone-900">4 · Decide</h2>
      {row.notPromotedReason && mode !== "pass" && (
        <p className="mt-1 text-xs text-stone-500">Passed on: “{row.notPromotedReason}”</p>
      )}
      <div className="mt-2 flex flex-wrap gap-2 text-sm">
        <button
          onClick={() => setMode(mode === "promote" ? null : "promote")}
          disabled={!row.gatesPassed}
          title={row.gatesPassed ? "" : "Both hard gates must pass first"}
          className="rounded-lg bg-stone-900 px-3 py-1.5 text-white disabled:opacity-30"
        >
          🚀 Promote
        </button>
        <button onClick={() => setMode(mode === "pass" ? null : "pass")} className="rounded-lg bg-stone-100 px-3 py-1.5 text-stone-700">
          Pass on it
        </button>
      </div>

      {mode === "pass" && (
        <form
          className="mt-2 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            run(() => passOn(row.id, reason), "Logged.");
            setMode(null);
          }}
        >
          <input
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="One line: why not this one?"
            className="min-w-0 flex-1 rounded-lg border border-stone-200 px-2 py-1 text-sm outline-none"
          />
          <button className="rounded-lg bg-stone-900 px-3 py-1 text-sm text-white">Save</button>
        </form>
      )}

      {mode === "promote" && (
        <div className="mt-3 flex flex-col gap-2">
          <div className="flex items-center gap-3 text-xs">
            <button
              onClick={async () => {
                setDrafting(true);
                setErr(null);
                const r = await aiDraftBrief(row.id);
                setDrafting(false);
                if (r.ok && r.data) setFields(r.data);
                else if (!r.ok) setErr(r.error);
              }}
              className="text-violet-700 hover:underline"
            >
              {drafting ? "Drafting…" : "✨ AI draft from your notes & research"}
            </button>
            {err && <span className="text-red-600">{err}</span>}
          </div>
          {BRIEF_FIELDS.map((f) => (
            <label key={f.key} className="text-sm">
              <span className="font-medium text-stone-900">{f.label}</span> <span className="text-xs text-stone-400">{f.help}</span>
              <textarea
                value={fields[f.key]}
                onChange={(e) => setFields({ ...fields, [f.key]: e.target.value })}
                rows={2}
                className="mt-0.5 w-full rounded-lg border border-stone-200 bg-stone-50 px-2 py-1 text-sm outline-none focus:bg-white"
              />
            </label>
          ))}
          <button
            onClick={() =>
              run(async () => {
                const r = await promote(row.id, fields);
                return r.ok ? { ok: true } : r;
              }, "Promoted 🚀")
            }
            className="self-start rounded-lg bg-emerald-600 px-4 py-1.5 text-sm text-white"
          >
            Promote & freeze this brief
          </button>
        </div>
      )}
    </section>
  );
}

function PromotedView({ brief, itemId, onReopen }: { brief: PromotedBrief; itemId: string; onReopen: () => void }) {
  return (
    <section className="rounded-xl border-2 border-emerald-300 bg-white p-4">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-sm font-semibold text-emerald-800">🚀 Promoted {brief.promoted_at.slice(0, 10)}: in Next to Build</h2>
        <a href={`/api/export/brief/${itemId}`} className="text-xs text-stone-500 hover:text-stone-900">Download .md</a>
        {brief.notion_page_url && (
          <a href={brief.notion_page_url} target="_blank" rel="noreferrer" className="text-xs text-stone-500 hover:text-stone-900">
            Open in Notion ↗
          </a>
        )}
        <button onClick={onReopen} className="ml-auto text-xs text-stone-400 hover:text-stone-800">
          Re-open for ranking
        </button>
      </div>
      <dl className="mt-2 flex flex-col gap-2 text-sm">
        {BRIEF_FIELDS.map((f) => (
          <div key={f.key}>
            <dt className="text-xs font-medium text-stone-500">{f.label}</dt>
            <dd className="whitespace-pre-wrap text-stone-800">{brief[f.key] || "—"}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

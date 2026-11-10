"use client";
// Develop workspace for one idea.
//  Left:   framework library (suggested first, progress like 2/4)
//  Middle: the chosen framework's fields — Write / AI draft / Ask me
//  Right:  Challenger + Expander voices, then the conviction check
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FRAMEWORKS, FRAMEWORK_BY_KEY, suggestFrameworks, type Field } from "@/agents/develop/frameworks";
import { acceptField, aiDraft, askMe, clearVoice, endAsk, saveConviction, saveField, voice } from "@/app/develop/actions";

const VERDICT_LABEL: Record<string, string> = {
  crowded: "Crowded",
  proven_beatable: "Proven, beatable",
  open_space: "Open space",
  dead_for_reason: "Dead for a reason",
};

export type DevRow = {
  framework_key: string;
  field_key: string;
  content: string;
  origin: "user" | "ai" | "ai_edited";
  confirmed: boolean;
  updated_at: string;
};
export type MsgRow = {
  id: string;
  thread: "ask" | "challenger" | "expander";
  framework_key: string | null;
  field_key: string | null;
  role: "ai" | "me";
  content: string;
  created_at: string;
};
export type IdeaHeader = {
  id: string;
  title: string;
  summary: string | null;
  why: string | null;
  sourceUrl: string | null;
  typeName: string | null;
  typeColor: string | null;
  thumb: string | null;
  excitement: number | null;
  worthIt: string | null;
  role: string | null;
  research: { verdict: string | null; status: string | null } | null;
};

export function DevelopWorkspace({
  idea,
  devs,
  messages,
  initialFramework,
}: {
  idea: IdeaHeader;
  devs: DevRow[];
  messages: MsgRow[];
  initialFramework: string | null;
}) {
  const filled = useMemo(() => {
    const m = new Map<string, number>();
    for (const d of devs) if (d.content.trim()) m.set(d.framework_key, (m.get(d.framework_key) ?? 0) + 1);
    return m;
  }, [devs]);
  const suggested = useMemo(() => suggestFrameworks(idea.typeName ?? undefined, filled, idea.role), [idea.typeName, filled, idea.role]);
  const [fwKey, setFwKey] = useState(
    initialFramework && FRAMEWORK_BY_KEY.has(initialFramework) ? initialFramework : suggested[0] ?? FRAMEWORKS[0].key,
  );
  const fw = FRAMEWORK_BY_KEY.get(fwKey)!;

  const pick = (k: string) => {
    setFwKey(k);
    window.history.replaceState(null, "", `?f=${k}`);
  };

  const groups = [...new Set(FRAMEWORKS.map((f) => f.group))];

  const progress = (k: string) => `${filled.get(k) ?? 0}/${FRAMEWORK_BY_KEY.get(k)!.fields.length}`;

  const library = (
    <div className="mt-1 flex flex-col gap-2">
      {groups.map((g) => (
        <div key={g}>
          <p className="text-[11px] text-stone-400">{g}</p>
          <div className="flex flex-wrap gap-1 lg:flex-col">
            {FRAMEWORKS.filter((f) => f.group === g).map((f) => (
              <FwButton key={f.key} active={f.key === fwKey} onClick={() => pick(f.key)} label={f.name} progress={progress(f.key)} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <div className="flex flex-col gap-4">
      {/* Idea header */}
      <div className="flex gap-3 rounded-xl border border-stone-200 bg-white p-4">
        {idea.thumb && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={idea.thumb} alt="" className="h-20 w-20 shrink-0 rounded-lg object-cover" />
        )}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 text-xs text-stone-500">
            <Link href="/develop" className="hover:text-stone-900">← Develop</Link>
            {idea.typeName && (
              <span className="rounded-full px-2 py-0.5 text-stone-800" style={{ background: idea.typeColor ?? "#eee" }}>
                {idea.typeName}
              </span>
            )}
            {idea.sourceUrl && (
              <a href={idea.sourceUrl} target="_blank" rel="noreferrer" className="truncate hover:text-stone-900">
                source ↗
              </a>
            )}
            <Link
              href={`/research/${idea.id}`}
              className="ml-auto rounded-full bg-stone-900 px-2 py-0.5 text-white hover:bg-stone-700"
            >
              🔎 Research
              {idea.research?.verdict
                ? ` · ${VERDICT_LABEL[idea.research.verdict] ?? idea.research.verdict}`
                : idea.research?.status === "queued"
                  ? " · queued"
                  : ""}
            </Link>
            <Link href={`/rank/${idea.id}`} className="rounded-full bg-stone-100 px-2 py-0.5 text-stone-700 hover:bg-stone-200">
              🏁 Rank
            </Link>
          </div>
          <h1 className="mt-1 text-lg font-semibold text-stone-900">{idea.title}</h1>
          {idea.why && <p className="mt-1 text-sm text-amber-800">Why · {idea.why}</p>}
          {idea.summary && <p className="mt-1 text-sm text-stone-500">{idea.summary}</p>}
        </div>
      </div>

      {(idea.role === "reference" || idea.role === "blueprint") && (
        <p className="rounded-lg bg-sky-50 px-3 py-2 text-sm text-sky-900">
          This is sorted as a <b>{idea.role === "reference" ? "reference" : "blueprint"}</b>, so it usually lives in the{" "}
          <Link href={`/library?tab=${idea.role === "reference" ? "references" : "playbooks"}`} className="underline">Library</Link>{" "}
          and gets linked to an idea instead of developed. You can still develop it here if it&apos;s really an idea.
        </p>
      )}

      <div className="grid gap-4 lg:grid-cols-[13rem_1fr_20rem]">
        {/* Framework library */}
        <aside className="flex flex-col gap-3">
          <div>
            <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-stone-400">Suggested</p>
            <div className="flex flex-wrap gap-1 lg:flex-col">
              {suggested.map((k) => (
                <FwButton key={k} active={k === fwKey} onClick={() => pick(k)} label={FRAMEWORK_BY_KEY.get(k)!.name} progress={progress(k)} star />
              ))}
            </div>
          </div>
          {/* Full library: always shown on wide screens, folded on phones so the fields stay near the top. */}
          <div className="hidden lg:block">
            <p className="text-xs font-semibold uppercase tracking-wide text-stone-400">All frameworks</p>
            {library}
          </div>
          <details className="lg:hidden">
            <summary className="cursor-pointer text-xs font-semibold uppercase tracking-wide text-stone-400">All frameworks</summary>
            {library}
          </details>
        </aside>

        {/* Fields */}
        <section className="flex min-w-0 flex-col gap-3">
          <div className="flex items-baseline justify-between">
            <h2 className="text-base font-semibold text-stone-900">
              {fw.name} <span className="text-sm font-normal text-stone-400">{fw.group}</span>
            </h2>
            <span className="text-xs text-stone-400">{progress(fw.key)} answered</span>
          </div>
          {fw.fields.map((field) => (
            <FieldBox
              key={`${fw.key}.${field.key}`}
              itemId={idea.id}
              frameworkKey={fw.key}
              field={field}
              dev={devs.find((d) => d.framework_key === fw.key && d.field_key === field.key)}
              askMsgs={messages.filter((m) => m.thread === "ask" && m.framework_key === fw.key && m.field_key === field.key)}
            />
          ))}
        </section>

        {/* Voices + conviction */}
        <aside className="flex flex-col gap-4">
          <Voices itemId={idea.id} messages={messages} />
          <Conviction itemId={idea.id} excitement={idea.excitement} worthIt={idea.worthIt} />
        </aside>
      </div>
    </div>
  );
}

function FwButton({ active, onClick, label, progress, star }: { active: boolean; onClick: () => void; label: string; progress: string; star?: boolean }) {
  const started = !progress.startsWith("0/");
  return (
    <button
      onClick={onClick}
      className={`flex items-center justify-between gap-2 rounded-lg px-2 py-1 text-left text-sm ${
        active ? "bg-stone-900 text-white" : "text-stone-700 hover:bg-stone-100"
      }`}
    >
      <span>{star && "✦ "}{label}</span>
      {started && <span className={`text-[11px] ${active ? "text-stone-300" : "text-stone-400"}`}>{progress}</span>}
    </button>
  );
}

// ---------- one field: Write / AI draft / Ask me ----------
function FieldBox({
  itemId,
  frameworkKey,
  field,
  dev,
  askMsgs,
}: {
  itemId: string;
  frameworkKey: string;
  field: Field;
  dev: DevRow | undefined;
  askMsgs: MsgRow[];
}) {
  const router = useRouter();
  const saved = dev?.content ?? "";
  const [text, setText] = useState(saved);
  const [busy, setBusy] = useState<null | "draft" | "ask" | "save">(null);
  const [error, setError] = useState<string | null>(null);
  const [answer, setAnswer] = useState("");
  const [pendingAnswer, setPendingAnswer] = useState<string | null>(null);
  const focused = useRef(false);

  // When the server sends a new version (AI draft, Ask me), show it, unless you're typing.
  useEffect(() => {
    if (!focused.current) setText(dev?.content ?? "");
  }, [dev?.content, dev?.updated_at]);

  async function run<T>(kind: "draft" | "ask" | "save", fn: () => Promise<{ ok: boolean; error?: string; data?: T }>) {
    setBusy(kind);
    setError(null);
    const r = await fn();
    if (!r.ok) setError(r.error ?? "Something went wrong");
    setBusy(null);
    router.refresh();
    return r;
  }

  const save = () => {
    focused.current = false;
    if (text.trim() === saved.trim()) return;
    run("save", () => saveField(itemId, frameworkKey, field.key, text));
  };

  const draft = () => {
    if (text.trim() && !confirm("Replace what's here with an AI draft?")) return;
    run("draft", () => aiDraft(itemId, frameworkKey, field.key));
  };

  const asking = askMsgs.length > 0;
  const startAsk = () => run("ask", () => askMe(itemId, frameworkKey, field.key, null));
  const sendAnswer = async () => {
    const a = answer.trim();
    if (!a) return;
    setAnswer("");
    setPendingAnswer(a);
    const r = await run<{ question: string | null }>("ask", () => askMe(itemId, frameworkKey, field.key, a));
    setPendingAnswer(null);
    if (r.ok && !r.data?.question) {
      await endAsk(itemId, frameworkKey, field.key);
      router.refresh();
    }
  };

  const status =
    !saved.trim()
      ? null
      : dev?.origin === "ai" && !dev.confirmed
        ? "ai-unchecked"
        : dev?.origin === "ai"
          ? "AI draft ✓"
          : dev?.origin === "ai_edited"
            ? "AI draft, edited by you"
            : "Your words";

  return (
    <div
      className={`rounded-xl border bg-white p-3 ${
        status === "ai-unchecked" ? "border-dashed border-violet-300" : "border-stone-200"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-sm font-medium text-stone-900">{field.question}</p>
          {field.help && <p className="text-xs text-stone-400">{field.help}</p>}
        </div>
        {status && status !== "ai-unchecked" && <span className="shrink-0 text-[11px] text-stone-400">{status}</span>}
      </div>

      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        onFocus={() => (focused.current = true)}
        onBlur={save}
        rows={Math.min(8, Math.max(2, text.split("\n").length + 1))}
        placeholder="Write it yourself…"
        className="mt-2 w-full resize-y rounded-lg border border-stone-200 bg-stone-50 px-2 py-1.5 text-sm outline-none focus:border-stone-400 focus:bg-white"
      />

      {status === "ai-unchecked" && (
        <div className="mt-1 flex items-center gap-2 text-xs">
          <span className="text-violet-700">AI draft — not checked yet. Edit it, or:</span>
          <button
            onClick={() => run("save", () => acceptField(itemId, frameworkKey, field.key))}
            className="rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-700 hover:bg-emerald-100"
          >
            ✓ Accept
          </button>
        </div>
      )}

      {/* Ask me conversation */}
      {(asking || pendingAnswer) && (
        <div className="mt-2 flex flex-col gap-1.5 rounded-lg bg-sky-50 p-2 text-sm">
          {askMsgs.map((m) => (
            <p key={m.id} className={m.role === "ai" ? "text-sky-900" : "self-end rounded-lg bg-white px-2 py-1 text-stone-700"}>
              {m.role === "ai" ? "🙋 " : ""}
              {m.content}
            </p>
          ))}
          {pendingAnswer && <p className="self-end rounded-lg bg-white px-2 py-1 text-stone-500">{pendingAnswer}</p>}
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              sendAnswer();
            }}
          >
            <input
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder="Your answer…"
              disabled={busy === "ask"}
              className="min-w-0 flex-1 rounded-lg border border-sky-200 bg-white px-2 py-1 outline-none"
            />
            <button disabled={busy === "ask" || !answer.trim()} className="rounded-lg bg-sky-700 px-2 py-1 text-white disabled:opacity-40">
              Send
            </button>
          </form>
          <button
            onClick={async () => {
              await endAsk(itemId, frameworkKey, field.key);
              router.refresh();
            }}
            className="self-start text-xs text-sky-700 hover:underline"
          >
            Stop asking
          </button>
        </div>
      )}

      <div className="mt-2 flex items-center gap-3 text-xs">
        <button onClick={draft} disabled={!!busy} className="text-violet-700 hover:underline disabled:opacity-40">
          {busy === "draft" ? "Drafting…" : "✨ AI draft"}
        </button>
        {!asking && (
          <button onClick={startAsk} disabled={!!busy} className="text-sky-700 hover:underline disabled:opacity-40">
            {busy === "ask" ? "Thinking…" : "🙋 Ask me"}
          </button>
        )}
        {busy === "ask" && asking && <span className="text-sky-700">Thinking…</span>}
        {busy === "save" && <span className="text-stone-400">Saving…</span>}
        {error && <span className="text-red-600">{error}</span>}
      </div>
    </div>
  );
}

// ---------- Challenger + Expander ----------
function Voices({ itemId, messages }: { itemId: string; messages: MsgRow[] }) {
  const router = useRouter();
  const [which, setWhich] = useState<"challenger" | "expander">("challenger");
  const [reply, setReply] = useState("");
  const [pending, setPending] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const thread = messages.filter((m) => m.thread === which);
  const box = useRef<HTMLDivElement>(null);

  // Keep the newest message in view, scrolling only inside the box (not the page).
  useEffect(() => {
    if (box.current) box.current.scrollTop = box.current.scrollHeight;
  }, [thread.length, pending, which]);

  async function go(text: string | null) {
    setBusy(true);
    setError(null);
    setPending(text);
    const r = await voice(itemId, which, text);
    if (!r.ok) setError(r.error);
    setPending(null);
    setBusy(false);
    router.refresh();
  }

  const info = {
    challenger: { label: "⚔️ Challenger", hint: "Finds the strongest reasons this fails, one at a time.", start: "Challenge me" },
    expander: { label: "🌱 Expander", hint: "Stretches the idea: new users, other industries, bigger or smaller.", start: "Expand it" },
  }[which];

  return (
    <div className="rounded-xl border border-stone-200 bg-white p-3">
      <div className="mb-2 flex gap-1 text-sm">
        {(["challenger", "expander"] as const).map((v) => (
          <button
            key={v}
            onClick={() => setWhich(v)}
            className={`rounded-lg px-2 py-1 ${which === v ? "bg-stone-900 text-white" : "text-stone-500 hover:bg-stone-100"}`}
          >
            {v === "challenger" ? "⚔️ Challenger" : "🌱 Expander"}
          </button>
        ))}
      </div>
      <p className="text-xs text-stone-400">{info.hint}</p>

      <div ref={box} className="mt-2 flex max-h-96 flex-col gap-2 overflow-y-auto text-sm">
        {thread.map((m) => (
          <p
            key={m.id}
            className={`whitespace-pre-wrap rounded-lg px-2 py-1.5 ${
              m.role === "ai" ? "bg-stone-100 text-stone-800" : "ml-6 bg-amber-50 text-stone-700"
            }`}
          >
            {m.content}
          </p>
        ))}
        {pending && <p className="ml-6 rounded-lg bg-amber-50 px-2 py-1.5 text-stone-500">{pending}</p>}
        {busy && <p className="text-xs text-stone-400">Thinking…</p>}
      </div>

      {thread.length === 0 && !busy ? (
        <button onClick={() => go(null)} className="mt-2 w-full rounded-lg bg-stone-900 py-1.5 text-sm text-white">
          {info.start}
        </button>
      ) : (
        <form
          className="mt-2 flex flex-col gap-1.5"
          onSubmit={(e) => {
            e.preventDefault();
            const t = reply.trim();
            if (!t) return;
            setReply("");
            go(t);
          }}
        >
          <textarea
            value={reply}
            onChange={(e) => setReply(e.target.value)}
            rows={2}
            disabled={busy}
            placeholder="Your answer…"
            className="w-full rounded-lg border border-stone-200 bg-stone-50 px-2 py-1 text-sm outline-none focus:bg-white"
          />
          <div className="flex items-center gap-3 text-xs">
            <button disabled={busy || !reply.trim()} className="rounded-lg bg-stone-900 px-2 py-1 text-white disabled:opacity-40">
              Reply
            </button>
            <button type="button" disabled={busy} onClick={() => go(null)} className="text-stone-500 hover:text-stone-900">
              Next point →
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                if (!confirm("Clear this conversation?")) return;
                await clearVoice(itemId, which);
                router.refresh();
              }}
              className="ml-auto text-stone-300 hover:text-red-600"
            >
              Clear
            </button>
          </div>
        </form>
      )}
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}

// ---------- conviction check ----------
function Conviction({ itemId, excitement, worthIt }: { itemId: string; excitement: number | null; worthIt: string | null }) {
  const router = useRouter();
  const [ex, setEx] = useState(excitement);
  const [worth, setWorth] = useState(worthIt);
  const [saved, setSaved] = useState(false);

  async function save(nextEx: number | null, nextWorth: string | null) {
    setEx(nextEx);
    setWorth(nextWorth);
    const r = await saveConviction(itemId, nextEx, nextWorth as "yes" | "not_yet" | "no" | null);
    setSaved(r.ok);
    router.refresh();
  }

  return (
    <div className="rounded-xl border border-stone-200 bg-white p-3 text-sm">
      <p className="font-medium text-stone-900">Conviction check</p>
      <p className="text-xs text-stone-400">Your gut, not the score. Do it when you finish developing.</p>
      <p className="mt-3 text-xs text-stone-600">How excited am I? (1–5)</p>
      <div className="mt-1 flex gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            onClick={() => save(ex === n ? null : n, worth)}
            className={`h-8 w-8 rounded-lg ${ex !== null && n <= ex ? "bg-amber-400 text-white" : "bg-stone-100 text-stone-500"}`}
          >
            {n}
          </button>
        ))}
      </div>
      <p className="mt-3 text-xs text-stone-600">Worth developing into a concept and testing?</p>
      <div className="mt-1 flex gap-1">
        {[
          ["yes", "Yes"],
          ["not_yet", "Not yet"],
          ["no", "No"],
        ].map(([v, label]) => (
          <button
            key={v}
            onClick={() => save(ex, worth === v ? null : v)}
            className={`rounded-lg px-3 py-1 ${worth === v ? "bg-stone-900 text-white" : "bg-stone-100 text-stone-600"}`}
          >
            {label}
          </button>
        ))}
      </div>
      {saved && <p className="mt-2 text-xs text-emerald-700">Saved ✓</p>}
    </div>
  );
}

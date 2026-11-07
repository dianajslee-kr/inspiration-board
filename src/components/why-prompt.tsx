"use client";

// "Why did you save this?" — one quick question right after saving.
// Answer in one line or skip. Your answer is kept word for word and
// re-tags the item (it's the strongest signal for the Capture agent).

import { useState } from "react";
import { saveWhyAnswer } from "@/app/actions";

export function WhyPrompt({
  itemId,
  question,
  loadingQuestion,
  onDone,
  compact = false,
}: {
  itemId: string;
  question: string | null;
  loadingQuestion?: boolean;
  onDone: (answered: boolean) => void;
  compact?: boolean;
}) {
  const [answer, setAnswer] = useState("");
  const [saving, setSaving] = useState(false);
  const shown = question ?? "Why did you save this? 왜 저장했나요?";

  async function submit() {
    if (!answer.trim()) return;
    setSaving(true);
    await saveWhyAnswer(itemId, answer, shown);
    setSaving(false);
    onDone(true);
  }

  return (
    <div className={`rounded-xl border border-amber-200 bg-amber-50 ${compact ? "p-3" : "p-4"}`}>
      <p className="text-sm text-amber-900">
        {shown}
        {loadingQuestion && <span className="ml-2 text-xs text-amber-700/70">(thinking of a better question…)</span>}
      </p>
      <div className="mt-2 flex gap-2">
        <input
          autoFocus={!compact}
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.nativeEvent.isComposing) submit();
            if (e.key === "Escape") onDone(false);
          }}
          placeholder="One line is enough · 한 줄이면 충분해요"
          className="min-w-0 flex-1 rounded-lg border border-amber-200 bg-white px-3 py-2 text-sm outline-none focus:border-amber-400"
        />
        <button
          onClick={submit}
          disabled={saving || !answer.trim()}
          className="rounded-lg bg-stone-900 px-3 py-2 text-sm text-white disabled:opacity-40"
        >
          {saving ? "Saving…" : "Save"}
        </button>
        <button onClick={() => onDone(false)} className="px-2 text-sm text-amber-800/70 hover:text-amber-900">
          Skip
        </button>
      </div>
    </div>
  );
}

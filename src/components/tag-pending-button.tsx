"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { tagPending } from "@/app/actions";

export function TagPendingButton({ count }: { count: number }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <div className="flex items-center justify-between rounded-xl border border-dashed border-stone-300 px-4 py-2 text-sm text-stone-600">
      <span>{msg ?? `${count} item${count > 1 ? "s" : ""} not tagged yet`}</span>
      <button
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await tagPending();
            setMsg(`Tagged ${r.done} of ${r.total}`);
            router.refresh();
          })
        }
        className="rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-medium text-white disabled:opacity-50"
      >
        {pending ? "Tagging…" : "Tag them now"}
      </button>
    </div>
  );
}

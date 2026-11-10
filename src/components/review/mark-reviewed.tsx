"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { markReviewed } from "@/app/review/actions";

export function MarkReviewed({ summary }: { summary: Record<string, unknown> }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [done, setDone] = useState(false);
  return (
    <button
      disabled={pending || done}
      onClick={() =>
        start(async () => {
          const r = await markReviewed(summary);
          if (r.ok) {
            setDone(true);
            router.refresh();
          }
        })
      }
      className="self-start rounded-lg bg-stone-900 px-4 py-2 text-sm text-white disabled:opacity-50"
    >
      {done ? "Reviewed ✓ See you next week" : pending ? "Saving…" : "✓ Done for this week"}
    </button>
  );
}

// Small capture window opened by the "Save to Board" bookmarklet.
// /capture?url=<page>&text=<selected text>
import { Suspense } from "react";
import { CaptureBox } from "@/components/capture-box";

async function Prefilled({ params }: { params: Promise<{ url?: string; text?: string }> }) {
  const { url = "", text = "" } = await params;
  const initial = [text.trim(), url.trim()].filter(Boolean).join("\n\n");
  return <CaptureBox initialText={initial} popup />;
}

export default function CapturePage({ searchParams }: { searchParams: Promise<{ url?: string; text?: string }> }) {
  return (
    <main className="mx-auto w-full max-w-xl px-4 py-5">
      <h1 className="mb-3 text-base font-semibold text-stone-900">Save to Board</h1>
      <Suspense fallback={<p className="text-sm text-stone-400">Loading…</p>}>
        <Prefilled params={searchParams} />
      </Suspense>
    </main>
  );
}

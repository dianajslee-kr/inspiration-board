"use client";

// The quick-capture box: type or paste text/links, and add screenshots,
// photos or PDFs (pick, drag-and-drop, or Cmd+V). Saving never waits for AI.

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { detectCapture } from "@/lib/capture/detect";
import { prepareFile, MAX_FILE_BYTES } from "@/lib/capture/prepare-image";
import { afterCapture } from "@/app/actions";
import { WhyPrompt } from "./why-prompt";

type Picked = { file: File; preview: string };

export function CaptureBox({ initialText = "", popup = false }: { initialText?: string; popup?: boolean } = {}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [text, setText] = useState(initialText);
  const [closedMsg, setClosedMsg] = useState(false);
  const [files, setFiles] = useState<Picked[]>([]);
  const [dragging, setDragging] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const saving = status !== null;
  const [justSaved, setJustSaved] = useState<{ id: string; question: string | null; loading: boolean } | null>(null);

  function addFiles(list: FileList | File[]) {
    const accepted: Picked[] = [];
    for (const f of Array.from(list)) {
      const ok = /^image\//.test(f.type) || f.type === "application/pdf" || /\.(heic|heif|pdf)$/i.test(f.name);
      if (!ok) continue;
      if (f.size > 50 * 1024 * 1024) {
        setError(`${f.name} is over 50 MB.`);
        continue;
      }
      const isPreviewable = /^image\/(png|jpe?g|webp|gif)$/.test(f.type);
      accepted.push({ file: f, preview: isPreviewable ? URL.createObjectURL(f) : "" });
    }
    setFiles((prev) => [...prev, ...accepted]);
  }

  function removeFile(i: number) {
    setFiles((prev) => {
      if (prev[i]?.preview) URL.revokeObjectURL(prev[i].preview);
      return prev.filter((_, j) => j !== i);
    });
  }

  async function save() {
    setError(null);
    if (!text.trim() && files.length === 0) {
      setError("Type a note, paste a link, or add an image first.");
      return;
    }
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setError("You're signed out. Reload the page and sign in again.");
      return;
    }

    try {
      setStatus("Saving…");
      const fields = detectCapture(text, files.length);
      const { data: item, error: itemErr } = await supabase
        .from("items")
        .insert(fields)
        .select("id")
        .single();
      if (itemErr || !item) throw new Error(itemErr?.message ?? "Could not save.");

      for (let i = 0; i < files.length; i++) {
        setStatus(`Uploading ${i + 1} of ${files.length}…`);
        const prepared = await prepareFile(files[i].file);
        if (prepared.blob.size > MAX_FILE_BYTES) {
          throw new Error(`${files[i].file.name} is still over 10 MB after shrinking.`);
        }
        const path = `${user.id}/${item.id}/${i}-${crypto.randomUUID().slice(0, 8)}.${prepared.ext}`;
        const { error: upErr } = await supabase.storage
          .from("captures")
          .upload(path, prepared.blob, { contentType: prepared.mime });
        if (upErr) throw new Error(upErr.message);
        const { error: attErr } = await supabase.from("attachments").insert({
          item_id: item.id,
          storage_path: path,
          mime_type: prepared.mime,
          kind: prepared.kind,
          position: i,
        });
        if (attErr) throw new Error(attErr.message);
      }

      files.forEach((f) => f.preview && URL.revokeObjectURL(f.preview));
      setText("");
      setFiles([]);
      setStatus(null);
      router.refresh();
      // Ask "why?" right away; the Capture agent tailors the question in a few seconds.
      setJustSaved({ id: item.id, question: null, loading: true });
      afterCapture(item.id)
        .then(({ whyQuestion }) => {
          setJustSaved((cur) => (cur && cur.id === item.id ? { ...cur, question: whyQuestion, loading: false } : cur));
          router.refresh();
        })
        .catch(() =>
          setJustSaved((cur) => (cur && cur.id === item.id ? { ...cur, loading: false } : cur)),
        );
    } catch (e) {
      setStatus(null);
      setError(e instanceof Error ? e.message : "Something went wrong.");
    }
  }

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        if (e.dataTransfer.files.length) addFiles(e.dataTransfer.files);
      }}
      className={`rounded-2xl border bg-white p-4 transition ${
        dragging ? "border-stone-900 ring-2 ring-stone-900/10" : "border-stone-200"
      }`}
    >
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        onPaste={(e) => {
          if (e.clipboardData.files.length) {
            e.preventDefault();
            addFiles(e.clipboardData.files);
          }
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) save();
        }}
        rows={3}
        placeholder="메모, 링크, 생각… Paste a note, an Instagram link, or a screenshot"
        className="w-full resize-none bg-transparent text-[15px] text-stone-900 outline-none placeholder:text-stone-400"
      />

      {files.length > 0 && (
        <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
          {files.map((f, i) => (
            <div key={i} className="relative h-20 w-20 shrink-0 overflow-hidden rounded-lg border border-stone-200 bg-stone-100">
              {f.preview ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={f.preview} alt="" className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full items-center justify-center p-1 text-center text-[11px] text-stone-500">
                  {f.file.name.split(".").pop()?.toUpperCase()}
                </div>
              )}
              <button
                onClick={() => removeFile(i)}
                aria-label="Remove"
                className="absolute right-1 top-1 rounded-full bg-black/60 px-1.5 text-xs text-white"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="mt-3 flex items-center justify-between gap-2">
        <button
          onClick={() => inputRef.current?.click()}
          className="rounded-lg border border-stone-200 px-3 py-2 text-sm text-stone-700 hover:bg-stone-50"
        >
          + Image
        </button>
        <input
          ref={inputRef}
          type="file"
          accept="image/*,.heic,.heif,application/pdf"
          multiple
          hidden
          onChange={(e) => {
            if (e.target.files) addFiles(e.target.files);
            e.target.value = "";
          }}
        />
        <div className="flex items-center gap-3">
          {status && <span className="text-xs text-stone-500">{status}</span>}
          <button
            onClick={save}
            disabled={saving}
            className="rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-700 disabled:opacity-50"
          >
            Save
          </button>
        </div>
      </div>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
      {closedMsg && <p className="mt-2 text-sm text-emerald-700">Saved ✓ You can close this window.</p>}
      {justSaved && (
        <div className="mt-3">
          <WhyPrompt
            key={justSaved.id}
            itemId={justSaved.id}
            question={justSaved.question}
            loadingQuestion={justSaved.loading}
            onDone={() => {
              setJustSaved(null);
              router.refresh();
              if (popup) {
                setClosedMsg(true);
                setTimeout(() => window.close(), 600);
              }
            }}
          />
        </div>
      )}
    </div>
  );
}

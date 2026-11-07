"use client";

import { useState, useTransition } from "react";
import { createCaptureKey, revokeCaptureKey } from "./actions";

export function NewKeyForm() {
  const [label, setLabel] = useState("iPhone Shortcut");
  const [key, setKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [pending, start] = useTransition();

  return (
    <div>
      <div className="flex gap-2">
        <input
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          className="flex-1 rounded-lg border border-stone-200 px-3 py-2 text-sm outline-none focus:border-stone-400"
          placeholder="Name, e.g. iPhone Shortcut"
        />
        <button
          disabled={pending}
          onClick={() =>
            start(async () => {
              setError(null);
              const res = await createCaptureKey(label);
              if ("error" in res && res.error) setError(res.error);
              else if ("key" in res && res.key) {
                setKey(res.key);
                setCopied(false);
              }
            })
          }
          className="rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          Create key
        </button>
      </div>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
      {key && (
        <div className="mt-3 rounded-lg border border-amber-300 bg-amber-50 p-3">
          <p className="text-xs text-amber-800">Copy it now. It won&apos;t be shown again.</p>
          <div className="mt-2 flex gap-2">
            <code className="flex-1 break-all rounded bg-white px-2 py-1 text-xs text-stone-800">{key}</code>
            <button
              onClick={async () => {
                await navigator.clipboard.writeText(key);
                setCopied(true);
              }}
              className="rounded border border-amber-300 px-2 text-xs text-amber-900"
            >
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function RevokeButton({ id }: { id: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      disabled={pending}
      onClick={() => {
        if (confirm("Remove this key? Anything using it will stop saving.")) start(() => revokeCaptureKey(id));
      }}
      className="text-xs text-stone-400 hover:text-red-600"
    >
      Remove
    </button>
  );
}

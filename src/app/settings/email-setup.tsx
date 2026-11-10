"use client";
// Email forwarding setup: copy the Gmail script and follow 5 steps.
import { useState } from "react";

export function EmailSetup() {
  const [copied, setCopied] = useState(false);
  return (
    <div className="text-sm text-stone-600">
      <ol className="list-decimal space-y-1 pl-5">
        <li>
          Above, make a capture key called <b>Email</b> and keep it open.
        </li>
        <li>
          Go to <a href="https://script.google.com" target="_blank" rel="noreferrer" className="underline">script.google.com</a> →{" "}
          <b>New project</b>. Delete what&apos;s there and paste the script:{" "}
          <button
            onClick={async () => {
              const code = await fetch("/gmail-to-board.gs").then((r) => r.text());
              await navigator.clipboard.writeText(code);
              setCopied(true);
            }}
            className="rounded bg-stone-900 px-2 py-0.5 text-xs text-white"
          >
            {copied ? "Script copied ✓" : "Copy script"}
          </button>
        </li>
        <li>
          <b>Project Settings</b> (gear) → <b>Script properties</b> → add <code>CAPTURE_KEY</code> = your Email key.
        </li>
        <li>
          Back in the editor, pick <b>setup</b> and press <b>▶ Run</b>. Allow the permissions. It runs every 10 minutes from then on.
        </li>
        <li>
          In Gmail, make a filter: <b>To:</b> <code>yourname+board@gmail.com</code> → <b>Apply label: board</b>. Now forward anything to
          that address. Or just add the <b>board</b> label to any email.
        </li>
      </ol>
      <p className="mt-2 text-xs text-stone-400">
        Saved emails get the label <b>board/saved</b>. Only the sender&apos;s name is kept, not their address. Don&apos;t forward
        confidential client or participant emails (tagging uses free Gemini).
      </p>
    </div>
  );
}

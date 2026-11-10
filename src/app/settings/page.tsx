import { Suspense } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { NewKeyForm, RevokeButton } from "./key-controls";
import { Bookmarklet } from "./bookmarklet";
import { BackupPanel } from "./backup";
import { EmailSetup } from "./email-setup";
import { notionReady } from "@/lib/notion";

async function KeyList() {
  const supabase = await createClient();
  const { data: keys } = await supabase
    .from("capture_keys")
    .select("id, label, created_at, last_used_at, revoked_at")
    .order("created_at", { ascending: false });
  const active = (keys ?? []).filter((k) => !k.revoked_at);
  if (!active.length) return <p className="text-sm text-stone-400">No capture keys yet.</p>;
  return (
    <ul className="divide-y divide-stone-100">
      {active.map((k) => (
        <li key={k.id} className="flex items-center justify-between py-2 text-sm">
          <div>
            <p className="text-stone-800">{k.label}</p>
            <p className="text-xs text-stone-400">
              Made {new Date(k.created_at).toLocaleDateString("ko-KR")} ·{" "}
              {k.last_used_at ? `last used ${new Date(k.last_used_at).toLocaleString("ko-KR")}` : "never used"}
            </p>
          </div>
          <RevokeButton id={k.id} />
        </li>
      ))}
    </ul>
  );
}

export default function SettingsPage() {
  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-6">
      <Link href="/" className="text-sm text-stone-500 hover:text-stone-900">← Back</Link>
      <h1 className="mt-3 text-xl font-semibold text-stone-900">Settings</h1>
      <section className="mt-6 rounded-2xl border border-stone-200 bg-white p-5">
        <h2 className="font-medium text-stone-900">Browser button (bookmarklet)</h2>
        <p className="mt-1 text-sm text-stone-500">
          Drag this button to your bookmarks bar (show it with Cmd+Shift+B). On any page, click it to save
          that page. Select some text first to include it.
        </p>
        <div className="mt-3">
          <Bookmarklet />
        </div>
      </section>
      <section className="mt-6 rounded-2xl border border-stone-200 bg-white p-5">
        <h2 className="font-medium text-stone-900">Capture keys</h2>
        <p className="mt-1 text-sm text-stone-500">
          A private key that lets your iPhone Shortcut and the browser bookmarklet save to your board.
          Treat it like a password. If one leaks, remove it and make a new one.
        </p>
        <div className="mt-4">
          <NewKeyForm />
        </div>
        <div className="mt-4">
          <Suspense fallback={<p className="text-sm text-stone-400">Loading…</p>}>
            <KeyList />
          </Suspense>
        </div>
      </section>
      <section className="mt-6 rounded-2xl border border-stone-200 bg-white p-5">
        <h2 className="font-medium text-stone-900">📧 Email to Board (Gmail)</h2>
        <div className="mt-2">
          <EmailSetup />
        </div>
      </section>
      <section className="mt-6 rounded-2xl border border-stone-200 bg-white p-5">
        <h2 className="font-medium text-stone-900">Import</h2>
        <p className="mt-1 text-sm text-stone-500">
          Bring in your Instagram saved posts (from Instagram&apos;s export) or many notes at once.{" "}
          <Link href="/import" className="underline">Open Import →</Link>
        </p>
      </section>
      <section className="mt-6 rounded-2xl border border-stone-200 bg-white p-5">
        <h2 className="font-medium text-stone-900">Backup</h2>
        <p className="mt-1 mb-3 text-sm text-stone-500">Your board is yours: download everything, or keep a copy in Notion.</p>
        <BackupPanel notionConnected={notionReady()} />
      </section>
    </main>
  );
}

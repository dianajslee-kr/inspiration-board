import { Suspense } from "react";
import Link from "next/link";
import { CaptureBox } from "@/components/capture-box";
import { ItemList, type Filters } from "@/components/item-list";

export default function Home({ searchParams }: { searchParams: Promise<Filters> }) {
  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-6">
      <header className="mb-4 flex items-center justify-between">
        <h1 className="text-xl font-semibold text-stone-900">Inspiration Board</h1>
        <nav className="flex items-center gap-4 text-sm text-stone-500">
          <Link href="/settings" className="hover:text-stone-900">Settings</Link>
          <form action="/auth/signout" method="post">
            <button className="hover:text-stone-900">Sign out</button>
          </form>
        </nav>
      </header>
      <CaptureBox />
      <section className="mt-6">
        <Suspense fallback={<p className="text-sm text-stone-400">Loading your ideas…</p>}>
          <ItemList filtersPromise={searchParams} />
        </Suspense>
      </section>
    </main>
  );
}

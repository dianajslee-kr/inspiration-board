import { Suspense } from "react";
import { AppNav } from "@/components/app-nav";
import { CaptureBox } from "@/components/capture-box";
import { ItemList, type Filters } from "@/components/item-list";
import { ReviewBanner } from "@/components/review/review-banner";

export default function Home({ searchParams }: { searchParams: Promise<Filters> }) {
  return (
    <main className="mx-auto w-full max-w-2xl px-4 pb-6">
      <AppNav active="inbox" />
      <Suspense fallback={null}>
        <ReviewBanner />
      </Suspense>
      <CaptureBox />
      <section className="mt-6">
        <Suspense fallback={<p className="text-sm text-stone-400">Loading your ideas…</p>}>
          <ItemList filtersPromise={searchParams} />
        </Suspense>
      </section>
    </main>
  );
}

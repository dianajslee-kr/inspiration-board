import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";

async function Welcome() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { count } = await supabase.from("tags").select("*", { count: "exact", head: true });

  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-8">
      <p className="text-sm text-stone-500">Signed in as</p>
      <p className="text-lg font-medium text-stone-900">{user?.email}</p>
      <p className="mt-4 text-sm text-stone-600">
        Database connected · {count ?? 0} built-in tags ready
      </p>
      <form action="/auth/signout" method="post" className="mt-6">
        <button className="text-sm text-stone-500 underline hover:text-stone-900">Sign out</button>
      </form>
    </div>
  );
}

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-4">
      <h1 className="mb-6 text-2xl font-semibold text-stone-900">Inspiration Board</h1>
      <Suspense fallback={<p className="text-sm text-stone-500">Loading…</p>}>
        <Welcome />
      </Suspense>
    </main>
  );
}

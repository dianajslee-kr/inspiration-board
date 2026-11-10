// Inbox banner: shows when the weekly review is due (never done, or 7+ days ago).
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

function dueSince(last: string | null) {
  return !last || Date.now() - new Date(last).getTime() > 7 * 86_400_000;
}

export async function ReviewBanner() {
  const supabase = await createClient();
  const { data, error } = await supabase.from("reviews").select("reviewed_at").order("reviewed_at", { ascending: false }).limit(1).maybeSingle();
  if (error || !dueSince(data?.reviewed_at ?? null)) return null;
  return (
    <Link href="/review" className="mb-3 block rounded-xl bg-violet-50 px-3 py-2 text-sm text-violet-900 hover:bg-violet-100">
      🗓 Your weekly review is ready: 5 minutes to sort, connect and decide →
    </Link>
  );
}

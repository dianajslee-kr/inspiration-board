// SERVER ONLY. Uses the secret key, which skips the privacy lock.
// Only for /api/capture (iPhone Shortcut, bookmarklet), where there is no
// signed-in browser session. Never import this from a "use client" file.
import { createClient } from "@supabase/supabase-js";

export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}

// Supabase for the server (pages, API routes). Reads the signed-in user from cookies.
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { connection } from "next/server";

export async function createClient() {
  // Signed-in data is per request (Supabase also checks the clock for session expiry),
  // so tell Next.js not to prerender anything that uses this client.
  await connection();
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // Called from a page (read-only cookies). The proxy refreshes the session instead.
          }
        },
      },
    },
  );
}

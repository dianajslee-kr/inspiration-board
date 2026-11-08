"use client";

// While any item is still being tagged, quietly refresh the list every few seconds,
// and refresh whenever you come back to the app (e.g. after sharing from Instagram).
import { useEffect } from "react";
import { useRouter } from "next/navigation";

export function AutoRefresh({ active }: { active: boolean }) {
  const router = useRouter();
  useEffect(() => {
    const onVisible = () => document.visibilityState === "visible" && router.refresh();
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    const timer = active ? setInterval(() => router.refresh(), 4000) : undefined;
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
      if (timer) clearInterval(timer);
    };
  }, [active, router]);
  return null;
}

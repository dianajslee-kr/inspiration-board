"use client";

// Drag this button to the browser's bookmarks bar. Clicking it on any page opens
// a small window with that page's link (and any text you selected) ready to save.
import { useEffect, useRef } from "react";

export function Bookmarklet() {
  const ref = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    const origin = window.location.origin;
    const code =
      `javascript:(()=>{const s=String(getSelection()).slice(0,1500);` +
      `window.open('${origin}/capture?url='+encodeURIComponent(location.href)+'&text='+encodeURIComponent(s),` +
      `'board','width=560,height=680')})()`;
    // React blocks javascript: links in JSX, so set it directly.
    ref.current?.setAttribute("href", code);
  }, []);
  return (
    <a
      ref={ref}
      onClick={(e) => e.preventDefault()}
      className="inline-block cursor-grab rounded-lg bg-amber-200 px-3 py-2 text-sm font-medium text-amber-950"
    >
      ＋ Save to Board
    </a>
  );
}

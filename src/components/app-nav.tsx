// Top bar shared by Inbox and Board.
import Link from "next/link";

export function AppNav({ active }: { active: "inbox" | "board" | "settings" }) {
  const tab = (href: string, key: string, label: string) => (
    <Link
      href={href}
      className={`rounded-lg px-3 py-1.5 ${active === key ? "bg-stone-900 text-white" : "text-stone-500 hover:text-stone-900"}`}
    >
      {label}
    </Link>
  );
  return (
    <header className="flex items-center justify-between gap-3 py-3">
      <div className="flex items-center gap-1 text-sm">
        <span className="mr-2 hidden font-semibold text-stone-900 sm:inline">Inspiration Board</span>
        {tab("/", "inbox", "Inbox")}
        {tab("/board", "board", "Board")}
      </div>
      <nav className="flex items-center gap-4 text-sm text-stone-500">
        <Link href="/settings" className={active === "settings" ? "text-stone-900" : "hover:text-stone-900"}>
          Settings
        </Link>
        <form action="/auth/signout" method="post">
          <button className="hover:text-stone-900">Sign out</button>
        </form>
      </nav>
    </header>
  );
}

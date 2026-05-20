import Link from "next/link";
import { SearchBox } from "./SearchBox";
import { MarketClock } from "./MarketClock";

export function Nav() {
  return (
    <header className="sticky top-0 z-30 backdrop-blur bg-[var(--background)]/80 border-b border-[var(--border)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center gap-4">
        <Link href="/" className="font-semibold tracking-tight shrink-0">
          <span className="text-[var(--accent-bright)]">US</span>Stocks
        </Link>
        <nav className="hidden sm:flex items-center gap-4 text-sm">
          <Link href="/" className="text-[var(--foreground-muted)] hover:text-[var(--foreground)]">Dashboard</Link>
          <Link href="/screener" className="text-[var(--foreground-muted)] hover:text-[var(--foreground)]">Screener</Link>
          <Link href="/chat" className="text-[var(--foreground-muted)] hover:text-[var(--foreground)]">Chat</Link>
          <Link href="/journal" className="text-[var(--foreground-muted)] hover:text-[var(--foreground)]">Journal</Link>
        </nav>
        <details className="sm:hidden relative">
          <summary className="list-none cursor-pointer text-[var(--foreground-muted)] hover:text-[var(--foreground)] text-sm">
            Menu
          </summary>
          <div className="absolute left-0 mt-2 w-40 rounded-md bg-[var(--background-card)] border border-[var(--border)] shadow-lg z-40">
            <Link href="/" className="block px-3 py-2 text-sm hover:bg-[var(--background-elevated)]">Dashboard</Link>
            <Link href="/screener" className="block px-3 py-2 text-sm hover:bg-[var(--background-elevated)]">Screener</Link>
            <Link href="/chat" className="block px-3 py-2 text-sm hover:bg-[var(--background-elevated)]">Chat</Link>
            <Link href="/journal" className="block px-3 py-2 text-sm hover:bg-[var(--background-elevated)]">Journal</Link>
          </div>
        </details>
        <div className="ml-auto flex items-center gap-3 min-w-0">
          <MarketClock variant="chip" />
          <div className="w-full max-w-xs">
            <SearchBox />
          </div>
        </div>
      </div>
    </header>
  );
}

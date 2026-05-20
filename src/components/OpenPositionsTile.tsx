"use client";

import Link from "next/link";
import { useJournal } from "@/lib/store/journal";

export function OpenPositionsTile() {
  const all = useJournal();
  const open = all.filter((e) => !e.closedAt);
  if (open.length === 0) return null;
  return (
    <Link
      href="/journal"
      className="rounded-md bg-[var(--background-card)] border border-[var(--border)] px-3 py-2 hover:border-[var(--accent)] text-sm flex items-center gap-3"
    >
      <span className="text-[var(--foreground-muted)]">Open positions</span>
      <span className="font-semibold text-[var(--accent-bright)]">{open.length}</span>
      <span className="ml-auto text-xs text-[var(--foreground-muted)]">
        {open.slice(0, 4).map((e) => e.symbol).join(" · ")}
        {open.length > 4 ? ` +${open.length - 4}` : ""}
      </span>
    </Link>
  );
}

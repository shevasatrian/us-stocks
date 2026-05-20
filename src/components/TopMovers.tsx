"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { Quote } from "@/lib/types";
import { fmtPct, fmtPrice, fmtVolume } from "@/lib/formatters";

type Movers = { gainers: Quote[]; losers: Quote[]; active: Quote[] };
type Tab = "gainers" | "losers" | "active";

export function TopMovers() {
  const [data, setData] = useState<Movers | null>(null);
  const [tab, setTab] = useState<Tab>("gainers");

  useEffect(() => {
    let cancel = false;
    async function load() {
      try {
        const res = await fetch("/api/market/movers");
        if (!res.ok) return;
        const m: Movers = await res.json();
        if (!cancel) setData(m);
      } catch { /* ignore */ }
    }
    load();
    const id = setInterval(load, 30_000);
    return () => { cancel = true; clearInterval(id); };
  }, []);

  const items = data?.[tab] ?? [];
  return (
    <div className="rounded-lg bg-[var(--background-card)] border border-[var(--border)] overflow-hidden">
      <div className="px-4 py-3 border-b border-[var(--border)] flex items-center gap-1">
        <h2 className="text-sm font-semibold mr-2">Movers</h2>
        {(["gainers", "losers", "active"] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={
              "text-xs px-2 py-1 rounded " +
              (tab === t
                ? "bg-[var(--background-elevated)] text-[var(--foreground)]"
                : "text-[var(--foreground-muted)] hover:text-[var(--foreground)]")
            }
          >
            {t}
          </button>
        ))}
      </div>
      <ul className="divide-y divide-[var(--border)]">
        {items.map((q) => {
          const positive = q.changePct >= 0;
          return (
            <li key={q.symbol}>
              <Link
                href={`/stocks/${q.symbol}`}
                className="flex items-center justify-between px-4 py-2 hover:bg-[var(--background-elevated)]"
              >
                <div>
                  <div className="font-mono text-sm font-semibold">{q.symbol}</div>
                  <div className="text-[10px] text-[var(--foreground-muted)]">Vol {fmtVolume(q.volume)}</div>
                </div>
                <div className="text-right">
                  <div className="text-sm">{fmtPrice(q.price)}</div>
                  <div className={positive ? "text-xs text-[var(--bull)]" : "text-xs text-[var(--bear)]"}>
                    {fmtPct(q.changePct)}
                  </div>
                </div>
              </Link>
            </li>
          );
        })}
        {!items.length && (
          <li className="px-4 py-3 text-sm text-[var(--foreground-muted)]">Loading…</li>
        )}
      </ul>
    </div>
  );
}

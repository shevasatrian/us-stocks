"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { BullishPick, TradeStyle } from "@/lib/types";
import type { MarketState } from "@/lib/market/state";
import { fmtPrice, fmtPct } from "@/lib/formatters";

type ScreenerResponse = { marketState: MarketState; picks: BullishPick[] };

export function TopPicks({ style, limit = 5 }: { style: TradeStyle; limit?: number }) {
  const [data, setData] = useState<ScreenerResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let cancel = false;
    async function load() {
      try {
        setLoading(true);
        const res = await fetch(`/api/screener/bullish?style=${style}&limit=${limit}`);
        if (!res.ok) throw new Error(await res.text());
        const parsed: ScreenerResponse = await res.json();
        if (!cancel) setData(parsed);
      } catch (e) {
        if (!cancel) setErr(e instanceof Error ? e.message : String(e));
      } finally {
        if (!cancel) setLoading(false);
      }
    }
    load();
    return () => { cancel = true; };
  }, [style, limit]);

  const picks = data?.picks ?? [];
  const marketState = data?.marketState;
  const dayOffHours = style === "day" && marketState && marketState !== "open";

  return (
    <div className="rounded-lg bg-[var(--background-card)] border border-[var(--border)] overflow-hidden">
      <div className="px-4 py-3 border-b border-[var(--border)] flex items-baseline justify-between">
        <h2 className="text-sm font-semibold">
          Top {style === "day" ? "Day-Trade" : "Swing"} Bullish Picks
        </h2>
        <Link href={`/screener?style=${style}`} className="text-xs text-[var(--accent-bright)] hover:underline">
          View all →
        </Link>
      </div>
      {dayOffHours && (
        <div className="px-4 py-2 text-xs text-[var(--accent-bright)] bg-[var(--background-elevated)] border-b border-[var(--border)]">
          Market {marketState === "pre" ? "pre-open" : marketState === "post" ? "after-hours" : "closed"} — day-trade signals are evaluated during regular hours.
        </div>
      )}
      {loading ? (
        <div className="p-4 text-sm text-[var(--foreground-muted)]">
          Scanning {style === "day" ? "intraday" : "daily"} setups…
        </div>
      ) : err ? (
        <div className="p-4 text-sm text-[var(--bear)]">{err}</div>
      ) : picks.length === 0 ? (
        <div className="p-4 text-sm text-[var(--foreground-muted)]">
          {dayOffHours
            ? "Check back during market hours (09:30–16:00 ET)."
            : `No ${style} setups passing filters right now.`}
        </div>
      ) : (
        <ul>
          {picks.map((p) => {
            const positive = p.quote.changePct >= 0;
            return (
              <li key={p.symbol} className="border-b border-[var(--border)] last:border-0">
                <Link
                  href={`/stocks/${p.symbol}?style=${style}`}
                  className="block px-4 py-3 hover:bg-[var(--background-elevated)]"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-baseline gap-2">
                        <span className="font-mono text-sm font-semibold">{p.symbol}</span>
                        <span className="text-xs text-[var(--foreground-muted)] truncate">{p.name}</span>
                      </div>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {p.reasons.slice(0, 2).map((r) => (
                          <span key={r} className="text-[10px] text-[var(--foreground-muted)] bg-[var(--background-elevated)] rounded px-1.5 py-0.5">
                            {r}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-sm font-semibold">{fmtPrice(p.quote.price)}</div>
                      <div className={positive ? "text-xs text-[var(--bull)]" : "text-xs text-[var(--bear)]"}>
                        {fmtPct(p.quote.changePct)}
                      </div>
                      <div className="text-[10px] text-[var(--accent-bright)] mt-1">Score {p.score}</div>
                    </div>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

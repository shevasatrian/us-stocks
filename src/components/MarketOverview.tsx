"use client";

import { useEffect, useState } from "react";
import type { Quote } from "@/lib/types";
import { fmtPrice, fmtPct } from "@/lib/formatters";

export function MarketOverview() {
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let cancel = false;
    async function load() {
      try {
        const res = await fetch("/api/market/overview");
        if (!res.ok) throw new Error(await res.text());
        const data: Quote[] = await res.json();
        if (!cancel) setQuotes(data);
      } catch (e) {
        if (!cancel) setErr(e instanceof Error ? e.message : String(e));
      }
    }
    load();
    const id = setInterval(load, 20_000);
    return () => { cancel = true; clearInterval(id); };
  }, []);

  if (err && !quotes.length) {
    return (
      <div className="text-xs text-[var(--foreground-muted)]">
        Market data unavailable.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
      {quotes.map((q) => {
        const positive = q.changePct >= 0;
        return (
          <div
            key={q.symbol}
            className="rounded-md bg-[var(--background-card)] border border-[var(--border)] px-3 py-2"
          >
            <div className="flex items-baseline justify-between">
              <span className="text-xs text-[var(--foreground-muted)] font-mono">
                {q.symbol.replace("^", "")}
              </span>
              <span className={positive ? "text-[var(--bull)] text-xs" : "text-[var(--bear)] text-xs"}>
                {fmtPct(q.changePct)}
              </span>
            </div>
            <div className="text-sm font-semibold">{fmtPrice(q.price)}</div>
          </div>
        );
      })}
    </div>
  );
}

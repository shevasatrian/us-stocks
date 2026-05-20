"use client";

import { useCallback, useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import type { BullishPick, TradeStyle } from "@/lib/types";
import type { MarketState } from "@/lib/market/state";
import { fmtPct, fmtPrice } from "@/lib/formatters";

type ScreenerResponse = { marketState: MarketState; picks: BullishPick[] };

function ScreenerInner() {
  const search = useSearchParams();
  const router = useRouter();
  const initialStyle: TradeStyle = search.get("style") === "day" ? "day" : "swing";
  const [style, setStyle] = useState<TradeStyle>(initialStyle);
  const [data, setData] = useState<ScreenerResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(
    async (s: TradeStyle, refresh = false) => {
      try {
        if (refresh) setRefreshing(true); else setLoading(true);
        setErr(null);
        const url = `/api/screener/bullish?style=${s}&limit=20${refresh ? "&refresh=1" : ""}`;
        const res = await fetch(url);
        if (!res.ok) throw new Error(await res.text());
        const parsed: ScreenerResponse = await res.json();
        setData(parsed);
      } catch (e) {
        setErr(e instanceof Error ? e.message : String(e));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [],
  );

  useEffect(() => {
    load(style);
  }, [style, load]);

  const setStyleAndUrl = (s: TradeStyle) => {
    setStyle(s);
    router.replace(`/screener?style=${s}`);
  };

  const picks = data?.picks ?? [];
  const marketState = data?.marketState;
  const dayOffHours = style === "day" && marketState && marketState !== "open";

  return (
    <div className="space-y-4">
      <header className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Bullish Screener</h1>
        <div className="flex items-center gap-2">
          <button
            onClick={() => load(style, true)}
            disabled={refreshing || loading}
            className="text-xs px-3 py-1.5 rounded bg-[var(--background-elevated)] hover:bg-[var(--background-card)] border border-[var(--border)] disabled:opacity-50"
            title="Bust cache and re-scan"
          >
            {refreshing ? "Refreshing…" : "Refresh"}
          </button>
          <div className="flex bg-[var(--background-elevated)] rounded-md p-0.5">
            {(["day", "swing"] as TradeStyle[]).map((s) => (
              <button
                key={s}
                onClick={() => setStyleAndUrl(s)}
                className={
                  "px-3 py-1 text-sm rounded " +
                  (style === s
                    ? "bg-[var(--accent)] text-black"
                    : "text-[var(--foreground-muted)] hover:text-[var(--foreground)]")
                }
              >
                {s === "day" ? "Day Trade" : "Swing"}
              </button>
            ))}
          </div>
        </div>
      </header>

      <p className="text-sm text-[var(--foreground-muted)]">
        {style === "day"
          ? "Scanning ~60 high-volatility names for intraday breakouts above VWAP and the opening range."
          : "Scanning ~150 trending large-caps for daily setups with bullish trend, momentum, and volume confirmation."}
        {marketState && (
          <span className="ml-2 text-xs uppercase tracking-wide bg-[var(--background-elevated)] px-2 py-0.5 rounded">
            Market {marketState}
          </span>
        )}
      </p>

      {dayOffHours && (
        <div className="rounded-md bg-[var(--background-elevated)] border border-[var(--border)] p-3 text-sm text-[var(--accent-bright)]">
          Day-trade signals are evaluated during regular U.S. hours (09:30–16:00 ET).
          Switch to <button className="underline" onClick={() => setStyleAndUrl("swing")}>Swing</button>
          {" "}for setups that work outside RTH.
        </div>
      )}

      {loading ? (
        <div className="rounded-lg bg-[var(--background-card)] border border-[var(--border)] p-6 text-sm text-[var(--foreground-muted)]">
          Scanning… first run can take 10–30 seconds.
        </div>
      ) : err ? (
        <div className="rounded-lg bg-[var(--background-card)] border border-[var(--border)] p-4 text-sm text-[var(--bear)]">{err}</div>
      ) : picks.length === 0 ? (
        <div className="rounded-lg bg-[var(--background-card)] border border-[var(--border)] p-6 text-sm text-[var(--foreground-muted)]">
          {dayOffHours
            ? "Check back during market hours."
            : `No setups currently pass the ${style} filters. Try the other style, or click Refresh after market hours have advanced.`}
        </div>
      ) : (
        <div className="rounded-lg bg-[var(--background-card)] border border-[var(--border)] overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-xs text-[var(--foreground-muted)] uppercase">
              <tr>
                <th className="text-left px-4 py-2">Symbol</th>
                <th className="text-right px-4 py-2">Price</th>
                <th className="text-right px-4 py-2">Chg %</th>
                <th className="text-right px-4 py-2">Score</th>
                <th className="text-right px-4 py-2">Entry</th>
                <th className="text-right px-4 py-2">Stop</th>
                <th className="text-right px-4 py-2">T1 / T2</th>
                <th className="text-right px-4 py-2">Hold</th>
                <th className="text-left px-4 py-2">Why</th>
              </tr>
            </thead>
            <tbody>
              {picks.map((p) => {
                const positive = p.quote.changePct >= 0;
                return (
                  <tr
                    key={p.symbol}
                    className="border-t border-[var(--border)] hover:bg-[var(--background-elevated)]"
                  >
                    <td className="px-4 py-2">
                      <Link href={`/stocks/${p.symbol}?style=${style}`} className="font-mono font-semibold hover:text-[var(--accent-bright)]">
                        {p.symbol}
                      </Link>
                      <div className="text-[10px] text-[var(--foreground-muted)] truncate max-w-[160px]">{p.name}</div>
                    </td>
                    <td className="px-4 py-2 text-right font-mono">{fmtPrice(p.quote.price)}</td>
                    <td className={"px-4 py-2 text-right font-mono " + (positive ? "text-[var(--bull)]" : "text-[var(--bear)]")}>{fmtPct(p.quote.changePct)}</td>
                    <td className="px-4 py-2 text-right font-semibold text-[var(--accent-bright)]">{p.score}</td>
                    <td className="px-4 py-2 text-right font-mono">{fmtPrice(p.plan.entry.price)}</td>
                    <td className="px-4 py-2 text-right font-mono text-[var(--bear)]">{fmtPrice(p.plan.stop.price)}</td>
                    <td className="px-4 py-2 text-right font-mono text-[var(--bull)]">
                      {fmtPrice(p.plan.targets.t1)} / {fmtPrice(p.plan.targets.t2)}
                    </td>
                    <td className="px-4 py-2 text-right text-xs">{p.plan.expectedDurationLabel}</td>
                    <td className="px-4 py-2 text-xs text-[var(--foreground-muted)] max-w-[280px]">
                      {p.reasons.slice(0, 2).join(" · ")}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default function ScreenerPage() {
  return (
    <Suspense fallback={<div className="text-sm text-[var(--foreground-muted)]">Loading…</div>}>
      <ScreenerInner />
    </Suspense>
  );
}

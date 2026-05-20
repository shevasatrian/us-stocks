"use client";

import { useEffect, useState } from "react";
import { SMA } from "technicalindicators";
import type { Candle } from "@/lib/types";
import { CandleChart } from "./CandleChart";

type Interval = "1m" | "5m" | "15m" | "1h" | "1d" | "1wk";
type Range = "1d" | "5d" | "1mo" | "6mo" | "1y" | "2y";

const TIMEFRAMES: { id: Interval; label: string; range: Range }[] = [
  { id: "1m",  label: "1m",  range: "1d" },
  { id: "5m",  label: "5m",  range: "5d" },
  { id: "15m", label: "15m", range: "5d" },
  { id: "1h",  label: "1h",  range: "1mo" },
  { id: "1d",  label: "1d",  range: "6mo" },
  { id: "1wk", label: "1wk", range: "2y" },
];

function padArray(arr: number[], targetLen: number): (number | null)[] {
  const pad = targetLen - arr.length;
  const head: (number | null)[] = pad > 0 ? new Array(pad).fill(null) : [];
  return head.concat(arr);
}

export function StockChart({
  symbol,
  initialCandles,
  initialInterval = "1d",
}: {
  symbol: string;
  initialCandles: Candle[];
  initialInterval?: Interval;
}) {
  const [interval, setInterval] = useState<Interval>(initialInterval);
  const [candles, setCandles] = useState<Candle[]>(initialCandles);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (interval === initialInterval) {
      setCandles(initialCandles);
      return;
    }
    const tf = TIMEFRAMES.find((t) => t.id === interval);
    if (!tf) return;
    let cancel = false;
    setLoading(true);
    setErr(null);
    fetch(`/api/candles/${symbol}?interval=${tf.id}&range=${tf.range}`)
      .then(async (res) => {
        if (!res.ok) throw new Error(await res.text());
        return res.json() as Promise<Candle[]>;
      })
      .then((data) => {
        if (cancel) return;
        setCandles(Array.isArray(data) ? data : []);
      })
      .catch((e) => {
        if (!cancel) setErr(e instanceof Error ? e.message : String(e));
      })
      .finally(() => {
        if (!cancel) setLoading(false);
      });
    return () => { cancel = true; };
  }, [interval, symbol, initialCandles, initialInterval]);

  const closes = candles.map((c) => c.close);
  // Only compute long-period overlays when we have enough data.
  const sma20 = closes.length >= 20
    ? padArray(SMA.calculate({ period: 20, values: closes }), closes.length)
    : undefined;
  const sma50 = closes.length >= 50
    ? padArray(SMA.calculate({ period: 50, values: closes }), closes.length)
    : undefined;
  const sma200 = closes.length >= 200
    ? padArray(SMA.calculate({ period: 200, values: closes }), closes.length)
    : undefined;

  return (
    <div className="rounded-lg bg-[var(--background-card)] border border-[var(--border)] p-3">
      <div className="flex items-center justify-between mb-3">
        <div className="flex bg-[var(--background-elevated)] rounded-md p-0.5">
          {TIMEFRAMES.map((t) => (
            <button
              key={t.id}
              onClick={() => setInterval(t.id)}
              className={
                "px-2.5 py-1 text-xs rounded font-mono " +
                (interval === t.id
                  ? "bg-[var(--accent)] text-black"
                  : "text-[var(--foreground-muted)] hover:text-[var(--foreground)]")
              }
            >
              {t.label}
            </button>
          ))}
        </div>
        {loading && (
          <span className="text-xs text-[var(--foreground-muted)] animate-pulse">
            Loading {interval}…
          </span>
        )}
        {err && !loading && (
          <span className="text-xs text-[var(--bear)]">Failed to load</span>
        )}
      </div>

      {candles.length === 0 ? (
        <div className="h-[400px] flex items-center justify-center text-sm text-[var(--foreground-muted)]">
          No candles for this timeframe.
        </div>
      ) : (
        <CandleChart
          candles={candles}
          sma20={sma20}
          sma50={sma50}
          sma200={sma200}
          height={400}
        />
      )}

      <div className="mt-3 flex flex-wrap gap-4 text-xs text-[var(--foreground-muted)]">
        {sma20 && <span className="flex items-center gap-1"><span className="w-3 h-0.5 bg-[#7c9cf5] inline-block" /> SMA20</span>}
        {sma50 && <span className="flex items-center gap-1"><span className="w-3 h-0.5 bg-[#a3b9ff] inline-block" /> SMA50</span>}
        {sma200 && <span className="flex items-center gap-1"><span className="w-3 h-0.5 bg-[#f9d57e] inline-block" /> SMA200</span>}
      </div>
    </div>
  );
}

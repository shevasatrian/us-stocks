import type { Indicators } from "@/lib/types";

export function IndicatorBadges({ ind }: { ind: Indicators }) {
  const items: { label: string; value: string; tone?: "up" | "down" | "neutral" }[] = [
    { label: "RSI(14)", value: ind.rsi14.toFixed(1), tone: ind.rsi14 >= 50 ? "up" : "down" },
    { label: "ADX(14)", value: ind.adx14.toFixed(1), tone: ind.adx14 >= 20 ? "up" : "neutral" },
    {
      label: "MACD",
      value: `${ind.macd.histogram.toFixed(2)}`,
      tone: ind.macd.histogram > 0 ? "up" : "down",
    },
    {
      label: "SMA20",
      value: ind.sma20.toFixed(2),
    },
    {
      label: "SMA50",
      value: ind.sma50.toFixed(2),
    },
    {
      label: "Vol vs avg",
      value: `${ind.volumeRatio.toFixed(2)}x`,
      tone: ind.volumeRatio >= 1 ? "up" : "down",
    },
    {
      label: "BB %B",
      value: ind.bb.pctB.toFixed(2),
    },
  ];

  const toneClass = (t?: "up" | "down" | "neutral") =>
    t === "up"
      ? "text-[var(--bull)]"
      : t === "down"
      ? "text-[var(--bear)]"
      : "text-[var(--foreground)]";

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
      {items.map((it) => (
        <div
          key={it.label}
          className="rounded bg-[var(--background-elevated)] border border-[var(--border)] px-3 py-2"
        >
          <div className="text-[10px] uppercase tracking-wide text-[var(--foreground-muted)]">
            {it.label}
          </div>
          <div className={`text-sm font-mono ${toneClass(it.tone)}`}>{it.value}</div>
        </div>
      ))}
    </div>
  );
}

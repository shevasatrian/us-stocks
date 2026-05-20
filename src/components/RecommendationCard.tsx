import Link from "next/link";
import type { RecommendStockInput } from "@/lib/ai/tools";
import { fmtPrice } from "@/lib/formatters";
import { MarkdownRenderer } from "./MarkdownRenderer";
import { PositionSizerInline } from "./PositionSizer";
import { AddToJournal } from "./AddToJournal";

export function RecommendationCard({
  rec,
  partial,
  screenerReasons,
}: {
  rec: Partial<RecommendStockInput>;
  partial?: boolean;
  screenerReasons?: string[];
}) {
  const symbol = rec.symbol ?? "—";
  const targets = rec.targets ?? [];
  const risk =
    typeof rec.entry === "number" && typeof rec.stop === "number"
      ? rec.entry - rec.stop
      : null;
  const rr = (t: number | undefined) =>
    t != null && risk && risk > 0 ? ((t - (rec.entry ?? 0)) / risk).toFixed(1) + "R" : "—";

  const confColor =
    rec.confidence === "high"
      ? "text-[var(--bull)]"
      : rec.confidence === "low"
      ? "text-[var(--foreground-muted)]"
      : "text-[var(--accent-bright)]";

  const riskPct =
    typeof rec.entry === "number" && typeof rec.stop === "number" && rec.entry > 0
      ? (((rec.entry - rec.stop) / rec.entry) * 100).toFixed(2)
      : null;

  return (
    <div className="my-3 rounded-lg border border-[var(--accent)]/50 bg-[var(--background-card)] p-4">
      <div className="flex items-baseline justify-between mb-2">
        <div className="flex items-baseline gap-2">
          <Link
            href={`/stocks/${symbol}`}
            className="font-mono text-lg font-semibold hover:text-[var(--accent-bright)]"
          >
            {symbol}
          </Link>
          <span className="text-xs uppercase tracking-wide bg-[var(--background-elevated)] px-2 py-0.5 rounded">
            {rec.style ?? "—"}
          </span>
          {partial && (
            <span className="text-[10px] text-[var(--foreground-muted)] animate-pulse">
              streaming…
            </span>
          )}
        </div>
        <span className={`text-xs ${confColor}`}>
          {rec.confidence ? `${rec.confidence} confidence` : ""}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-y-1 gap-x-4 text-sm">
        <div className="text-[var(--foreground-muted)]">Entry</div>
        <div className="text-right font-mono">{fmtPrice(rec.entry)}</div>
        <div className="text-[var(--foreground-muted)]">
          Stop{riskPct ? ` (${riskPct}% risk)` : ""}
        </div>
        <div className="text-right font-mono text-[var(--bear)]">{fmtPrice(rec.stop)}</div>
        {targets.map((t, i) => (
          <span key={i} className="contents">
            <div className="text-[var(--foreground-muted)]">Target {i + 1} ({rr(t)})</div>
            <div className="text-right font-mono text-[var(--bull)]">{fmtPrice(t)}</div>
          </span>
        ))}
        <div className="text-[var(--foreground-muted)]">Hold</div>
        <div className="text-right">
          {rec.expectedDurationDays === 0
            ? "intraday"
            : rec.expectedDurationDays
            ? `~${rec.expectedDurationDays} days`
            : "—"}
        </div>
      </div>

      {screenerReasons && screenerReasons.length > 0 && (
        <div className="mt-3 pt-2 border-t border-[var(--border)]">
          <div className="text-[10px] uppercase tracking-wide text-[var(--foreground-muted)] mb-1">
            Screener signals
          </div>
          <ul className="text-xs space-y-0.5">
            {screenerReasons.slice(0, 5).map((r) => (
              <li key={r} className="text-[var(--foreground)]">• {r}</li>
            ))}
          </ul>
        </div>
      )}

      {rec.thesis && (
        <div className="mt-3 text-sm text-[var(--foreground)] leading-relaxed border-t border-[var(--border)] pt-2">
          <MarkdownRenderer>{rec.thesis}</MarkdownRenderer>
        </div>
      )}

      {typeof rec.entry === "number" && typeof rec.stop === "number" && (
        <PositionSizerInline entry={rec.entry} stop={rec.stop} />
      )}

      <div className="mt-3 pt-2 border-t border-[var(--border)] flex items-center justify-between gap-2">
        <Link
          href={`/chat?q=${encodeURIComponent(
            `Tell me more about ${symbol}'s setup, indicators, and risk`,
          )}`}
          className="text-xs text-[var(--accent-bright)] hover:underline"
        >
          Discuss this pick →
        </Link>
        {rec.symbol && rec.style && typeof rec.entry === "number" && typeof rec.stop === "number" && (
          <AddToJournal
            symbol={rec.symbol}
            style={rec.style}
            entry={rec.entry}
            stop={rec.stop}
            target={rec.targets?.[0] ?? rec.entry + (rec.entry - rec.stop) * 1.5}
          />
        )}
      </div>
    </div>
  );
}

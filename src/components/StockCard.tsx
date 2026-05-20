import Link from "next/link";
import { fmtPrice, fmtPct } from "@/lib/formatters";
import type { Quote } from "@/lib/types";

export function StockCard({ quote, sparkline }: { quote: Quote; sparkline?: React.ReactNode }) {
  const positive = quote.changePct >= 0;
  return (
    <Link
      href={`/stocks/${quote.symbol}`}
      className="block rounded-lg bg-[var(--background-card)] border border-[var(--border)] p-3 hover:border-[var(--accent)] transition-colors"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="font-mono text-sm font-semibold">{quote.symbol}</div>
          <div className="text-xs text-[var(--foreground-muted)] truncate max-w-[160px]">
            {quote.name}
          </div>
        </div>
        {sparkline}
      </div>
      <div className="mt-2 flex items-baseline justify-between">
        <div className="text-base font-semibold">{fmtPrice(quote.price)}</div>
        <div className={positive ? "text-[var(--bull)] text-sm" : "text-[var(--bear)] text-sm"}>
          {fmtPct(quote.changePct)}
        </div>
      </div>
    </Link>
  );
}

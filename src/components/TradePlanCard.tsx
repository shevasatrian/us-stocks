import type { TradePlan } from "@/lib/types";
import { fmtPrice } from "@/lib/formatters";
import { PositionSizerInline } from "./PositionSizer";
import { AddToJournal } from "./AddToJournal";

export function TradePlanCard({
  plan,
  reasons,
  symbol,
}: {
  plan: TradePlan;
  reasons?: string[];
  symbol?: string;
}) {
  const risk = plan.entry.price - plan.stop.price;
  const rr1 = risk > 0 ? (plan.targets.t1 - plan.entry.price) / risk : 0;
  const rr2 = risk > 0 ? (plan.targets.t2 - plan.entry.price) / risk : 0;
  const rr3 = risk > 0 ? (plan.targets.t3 - plan.entry.price) / risk : 0;
  const label = plan.style === "day" ? "Day-Trade Plan" : "Swing Plan";

  return (
    <div className="rounded-lg bg-[var(--background-card)] border border-[var(--border)] p-4">
      <div className="flex items-baseline justify-between mb-3">
        <h3 className="text-sm font-semibold">{label}</h3>
        <span className="text-xs text-[var(--accent-bright)]">{plan.expectedDurationLabel}</span>
      </div>

      <div className="grid grid-cols-2 gap-y-2 gap-x-4 text-sm">
        <div className="text-[var(--foreground-muted)]">Entry ({plan.entry.type})</div>
        <div className="text-right font-medium">{fmtPrice(plan.entry.price)}</div>

        <div className="text-[var(--foreground-muted)]">Stop ({plan.stop.basis.replace("_", " ")})</div>
        <div className="text-right font-medium text-[var(--bear)]">{fmtPrice(plan.stop.price)}</div>

        <div className="text-[var(--foreground-muted)]">Target 1 ({rr1.toFixed(1)}R)</div>
        <div className="text-right font-medium text-[var(--bull)]">{fmtPrice(plan.targets.t1)}</div>

        <div className="text-[var(--foreground-muted)]">Target 2 ({rr2.toFixed(1)}R)</div>
        <div className="text-right font-medium text-[var(--bull)]">{fmtPrice(plan.targets.t2)}</div>

        <div className="text-[var(--foreground-muted)]">
          Target 3 ({plan.targets.basis === "resistance" ? "resistance" : `${rr3.toFixed(1)}R`})
        </div>
        <div className="text-right font-medium text-[var(--bull)]">{fmtPrice(plan.targets.t3)}</div>
      </div>

      {plan.entry.note && (
        <div className="mt-3 text-xs text-[var(--foreground-muted)] border-t border-[var(--border)] pt-2">
          {plan.entry.note}
        </div>
      )}

      {reasons && reasons.length > 0 && (
        <div className="mt-3 pt-2 border-t border-[var(--border)]">
          <div className="text-xs text-[var(--foreground-muted)] mb-1">Why bullish</div>
          <ul className="text-xs space-y-1">
            {reasons.map((r) => (
              <li key={r} className="text-[var(--foreground)]">• {r}</li>
            ))}
          </ul>
        </div>
      )}

      <PositionSizerInline entry={plan.entry.price} stop={plan.stop.price} />

      {symbol && (
        <div className="mt-3 pt-2 border-t border-[var(--border)] flex justify-end">
          <AddToJournal
            symbol={symbol}
            style={plan.style}
            entry={plan.entry.price}
            stop={plan.stop.price}
            target={plan.targets.t1}
          />
        </div>
      )}
    </div>
  );
}

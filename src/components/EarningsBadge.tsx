import type { EarningsInfo } from "@/lib/types";

export function EarningsBadge({ earnings }: { earnings: EarningsInfo }) {
  if (!earnings.nextDate) return null;
  const nextTs = new Date(earnings.nextDate).getTime();
  if (!Number.isFinite(nextTs)) return null;
  const days = Math.ceil((nextTs - Date.now()) / (24 * 60 * 60 * 1000));
  if (days > 60 || days < -1) return null;

  const dateStr = new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(new Date(earnings.nextDate));

  const isWarning = days <= 14 && days >= 0;
  const isPast = days < 0;

  const classes = isWarning
    ? "rounded-md border border-yellow-300/40 bg-yellow-300/10 text-yellow-200 p-3"
    : "rounded-md border border-[var(--border)] bg-[var(--background-card)] text-[var(--foreground-muted)] p-3";

  const headline = isPast
    ? `Earnings reported ${Math.abs(days)} day${Math.abs(days) === 1 ? "" : "s"} ago`
    : days === 0
    ? "Earnings today"
    : `Earnings in ${days} day${days === 1 ? "" : "s"}`;

  return (
    <div className={classes}>
      <div className="text-xs uppercase tracking-wide opacity-70">
        Upcoming earnings{earnings.isEstimate ? " (est)" : ""}
      </div>
      <div className="mt-0.5 text-sm font-semibold">
        {headline} · {dateStr}
      </div>
      {isWarning && (
        <div className="mt-1 text-xs">
          Swing trades carry elevated risk through earnings. Plan around it.
        </div>
      )}
      {(earnings.estEPS != null || earnings.estRevenue != null) && (
        <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
          {earnings.estEPS != null && (
            <div>
              <span className="opacity-70">Est. EPS: </span>
              <span className="font-mono">${earnings.estEPS.toFixed(2)}</span>
            </div>
          )}
          {earnings.estRevenue != null && (
            <div>
              <span className="opacity-70">Est. Revenue: </span>
              <span className="font-mono">
                ${(earnings.estRevenue / 1e9).toFixed(2)}B
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

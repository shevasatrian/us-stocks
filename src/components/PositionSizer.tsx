"use client";

import { useEffect, useState } from "react";
import {
  computeSizing,
  setSizerSettings,
  useSizerSettings,
} from "@/lib/store/sizer";
import { fmtPrice } from "@/lib/formatters";

// Compact inline sizing display — used inside TradePlanCard / RecommendationCard.
export function PositionSizerInline({
  entry,
  stop,
}: {
  entry: number;
  stop: number;
}) {
  const settings = useSizerSettings();
  const { shares, dollarRisk, capital, capitalLimited } = computeSizing(
    entry,
    stop,
    settings,
  );
  if (!Number.isFinite(entry) || !Number.isFinite(stop) || entry <= stop) {
    return null;
  }
  return (
    <div className="mt-3 pt-2 border-t border-[var(--border)]">
      <div className="flex items-center justify-between text-[10px] uppercase tracking-wide text-[var(--foreground-muted)]">
        <span>Position size</span>
        <span>
          {fmtPrice(settings.accountSize)} acct · {settings.riskPercent}% risk
        </span>
      </div>
      <div className="mt-1 flex items-baseline justify-between text-sm">
        <span className="font-semibold">
          {shares} {shares === 1 ? "share" : "shares"}
        </span>
        <span className="text-[var(--foreground-muted)]">
          {fmtPrice(dollarRisk)} risk · {fmtPrice(capital)} capital
        </span>
      </div>
      {capitalLimited && (
        <div className="mt-1 text-[10px] text-yellow-300">
          Capital-limited — shares capped to fit account size.
        </div>
      )}
    </div>
  );
}

// Full sizing card with editable account size + risk %. Used on /stocks/[symbol].
export function PositionSizerForm({ className = "" }: { className?: string }) {
  const settings = useSizerSettings();
  const [acct, setAcct] = useState(String(settings.accountSize));
  const [risk, setRisk] = useState(String(settings.riskPercent));

  // Keep local input strings in sync if the store changes elsewhere
  // (e.g. another tab edits it), but only when the user isn't focused.
  useEffect(() => {
    if (typeof document === "undefined") return;
    if (document.activeElement?.tagName === "INPUT") return;
    setAcct(String(settings.accountSize));
    setRisk(String(settings.riskPercent));
  }, [settings.accountSize, settings.riskPercent]);

  const onCommit = () => {
    const a = Number(acct);
    const r = Number(risk);
    if (!Number.isFinite(a) || !Number.isFinite(r)) return;
    setSizerSettings({
      accountSize: Math.max(1, a),
      riskPercent: Math.max(0.05, Math.min(25, r)),
    });
  };

  return (
    <div className={`rounded-lg bg-[var(--background-card)] border border-[var(--border)] p-4 ${className}`}>
      <h3 className="text-sm font-semibold mb-3">Position Sizer</h3>
      <div className="grid grid-cols-2 gap-3">
        <label className="text-xs">
          <span className="block text-[var(--foreground-muted)] mb-1">Account size (USD)</span>
          <input
            type="number"
            inputMode="decimal"
            min={1}
            step={100}
            value={acct}
            onChange={(e) => setAcct(e.target.value)}
            onBlur={onCommit}
            onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }}
            className="w-full h-9 rounded-md bg-[var(--background-elevated)] border border-[var(--border)] px-2 text-sm font-mono focus:outline-none focus:border-[var(--accent)]"
          />
        </label>
        <label className="text-xs">
          <span className="block text-[var(--foreground-muted)] mb-1">Risk per trade (%)</span>
          <input
            type="number"
            inputMode="decimal"
            min={0.05}
            max={25}
            step={0.05}
            value={risk}
            onChange={(e) => setRisk(e.target.value)}
            onBlur={onCommit}
            onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }}
            className="w-full h-9 rounded-md bg-[var(--background-elevated)] border border-[var(--border)] px-2 text-sm font-mono focus:outline-none focus:border-[var(--accent)]"
          />
        </label>
      </div>
      <div className="mt-3 text-xs text-[var(--foreground-muted)]">
        Dollar risk per trade: <span className="font-mono text-[var(--foreground)]">
          {fmtPrice(settings.accountSize * (settings.riskPercent / 100))}
        </span>
      </div>
    </div>
  );
}

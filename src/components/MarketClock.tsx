"use client";

import { useEffect, useState } from "react";
import {
  dayOffset,
  formatCountdown,
  formatHM,
  formatHMS,
  formatTzAbbrev,
  formatWeekday,
  getHoliday,
  getMarketState,
  getNextMarketEvent,
  getSessionBounds,
  type MarketEventKind,
  type MarketState,
} from "@/lib/market/state";

const ET = "America/New_York";

type Variant = "chip" | "card";

const STATE_LABEL: Record<MarketState, string> = {
  pre: "PRE-MARKET",
  open: "OPEN",
  post: "AFTER-HOURS",
  closed: "CLOSED",
};

const STATE_DOT: Record<MarketState, string> = {
  pre: "bg-yellow-400",
  open: "bg-[var(--bull)]",
  post: "bg-orange-400",
  closed: "bg-zinc-500",
};

const STATE_TEXT: Record<MarketState, string> = {
  pre: "text-yellow-300",
  open: "text-[var(--bull)]",
  post: "text-orange-300",
  closed: "text-zinc-400",
};

const NEXT_VERB: Record<MarketEventKind, string> = {
  preOpen: "pre-market in",
  open: "opens in",
  close: "closes in",
  postClose: "after-hours ends in",
};

export function MarketClock({ variant }: { variant: Variant }) {
  const [now, setNow] = useState<Date | null>(null);
  const [localTz, setLocalTz] = useState<string>("UTC");

  useEffect(() => {
    setLocalTz(Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC");
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  if (!now) {
    // SSR placeholder — same size to avoid layout shift, no text mismatch.
    return variant === "chip" ? (
      <div className="hidden md:flex h-9 w-[300px]" aria-hidden="true" />
    ) : (
      <div className="h-[180px]" aria-hidden="true" />
    );
  }

  const state = getMarketState(now);
  const next = getNextMarketEvent(now);
  const countdown = formatCountdown(next.msUntil);
  const holiday = getHoliday(now);

  if (variant === "chip") {
    return (
      <ChipView
        now={now}
        localTz={localTz}
        state={state}
        countdown={countdown}
        nextKind={next.kind}
        holidayName={holiday?.name ?? null}
      />
    );
  }
  return (
    <CardView
      now={now}
      localTz={localTz}
      state={state}
      countdown={countdown}
      nextKind={next.kind}
      holidayName={holiday?.name ?? null}
      holidayKind={holiday?.kind ?? null}
    />
  );
}

function ChipView({
  now,
  localTz,
  state,
  countdown,
  nextKind,
  holidayName,
}: {
  now: Date;
  localTz: string;
  state: MarketState;
  countdown: string;
  nextKind: MarketEventKind;
  holidayName: string | null;
}) {
  const etTime = formatHM(now, ET);
  const localTime = formatHM(now, localTz);
  const localAbbrev = formatTzAbbrev(now, localTz);
  return (
    <div className="hidden md:flex items-center gap-3 h-9 px-3 rounded-md bg-[var(--background-elevated)] border border-[var(--border)] text-xs" title={holidayName ?? undefined}>
      <div className="flex items-center gap-1.5">
        <span className={`w-2 h-2 rounded-full ${STATE_DOT[state]}`} />
        <span className={`font-semibold tracking-wide ${STATE_TEXT[state]}`}>
          {holidayName ? "HOLIDAY" : STATE_LABEL[state]}
        </span>
      </div>
      <span className="text-[var(--foreground-muted)]">|</span>
      <span className="font-mono">
        <span className="text-[var(--foreground-muted)]">ET</span> {etTime}
      </span>
      <span className="font-mono">
        <span className="text-[var(--foreground-muted)]">{localAbbrev || "Local"}</span> {localTime}
      </span>
      <span className="text-[var(--foreground-muted)]">{NEXT_VERB[nextKind]} {countdown}</span>
    </div>
  );
}

function CardView({
  now,
  localTz,
  state,
  countdown,
  nextKind,
  holidayName,
  holidayKind,
}: {
  now: Date;
  localTz: string;
  state: MarketState;
  countdown: string;
  nextKind: MarketEventKind;
  holidayName: string | null;
  holidayKind: "closed" | "early" | null;
}) {
  const bounds = getSessionBounds(now);
  const etAbbrev = formatTzAbbrev(now, ET);
  const localAbbrev = formatTzAbbrev(now, localTz);
  const localCity = localTz.split("/").pop()?.replace(/_/g, " ") ?? localTz;

  const closeLabel = bounds.holiday?.kind === "early" ? "Close (early)" : "Close";
  const scheduleRows: Array<{ label: string; at: Date }> = [
    { label: "Pre-market", at: bounds.preOpen },
    { label: "Open", at: bounds.open },
    { label: closeLabel, at: bounds.close },
    { label: "After-hours end", at: bounds.postClose },
  ];

  return (
    <div className="rounded-lg bg-[var(--background-card)] border border-[var(--border)] p-4">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2 flex-wrap">
          <span className={`w-2.5 h-2.5 rounded-full ${STATE_DOT[state]}`} />
          <span className={`text-sm font-semibold tracking-wide ${STATE_TEXT[state]}`}>
            {STATE_LABEL[state]}
          </span>
          {holidayName && (
            <span className="text-xs text-yellow-300 bg-yellow-300/10 border border-yellow-300/30 rounded px-2 py-0.5">
              {holidayKind === "early" ? "Early close" : "Holiday"} · {holidayName}
            </span>
          )}
          <span className="text-sm text-[var(--foreground-muted)]">
            — {NEXT_VERB[nextKind]} {countdown}
          </span>
        </div>
        <span className="text-[10px] uppercase tracking-wide text-[var(--foreground-muted)]">
          Market Clock
        </span>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-4">
        <ClockBlock
          label={`New York (${etAbbrev || "ET"})`}
          weekday={formatWeekday(now, ET)}
          time={formatHMS(now, ET)}
        />
        <ClockBlock
          label={`${localCity} (${localAbbrev || "Local"})`}
          weekday={formatWeekday(now, localTz)}
          time={formatHMS(now, localTz)}
        />
      </div>

      <div className="border-t border-[var(--border)] pt-3">
        <div className="text-[10px] uppercase tracking-wide text-[var(--foreground-muted)] mb-2">
          Today&apos;s session
        </div>
        {!bounds.isWeekday && (
          <div className="text-xs text-[var(--foreground-muted)] mb-2">
            Weekend — market is closed. Next session opens Monday.
          </div>
        )}
        {bounds.holiday?.kind === "closed" && (
          <div className="text-xs text-[var(--foreground-muted)] mb-2">
            Holiday — market closed all day.
          </div>
        )}
        <table className="w-full text-xs">
          <tbody>
            {scheduleRows.map(({ label, at }) => {
              const etStr = formatHM(at, ET);
              const localStr = formatHM(at, localTz);
              const off = dayOffset(at, now, localTz);
              return (
                <tr key={label} className="border-t border-[var(--border)] first:border-0">
                  <td className="py-1.5 text-[var(--foreground-muted)]">{label}</td>
                  <td className="py-1.5 text-right font-mono">{etStr} {etAbbrev}</td>
                  <td className="py-1.5 text-right text-[var(--foreground-muted)]">→</td>
                  <td className="py-1.5 text-right font-mono">
                    {localStr} {localAbbrev}
                    {off && (
                      <span className="ml-1 text-[10px] text-[var(--accent-bright)]">
                        ({off})
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function ClockBlock({
  label,
  weekday,
  time,
}: {
  label: string;
  weekday: string;
  time: string;
}) {
  return (
    <div className="rounded-md bg-[var(--background-elevated)] border border-[var(--border)] px-3 py-2">
      <div className="text-[10px] uppercase tracking-wide text-[var(--foreground-muted)]">
        {label}
      </div>
      <div className="mt-1 flex items-baseline gap-2">
        <span className="text-xs text-[var(--foreground-muted)]">{weekday}</span>
        <span className="font-mono text-lg">{time}</span>
      </div>
    </div>
  );
}

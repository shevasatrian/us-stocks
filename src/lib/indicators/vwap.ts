import type { Candle } from "@/lib/types";

// Session-anchored VWAP. Resets at the start of each ET trading day.
// Assumes intraday candles (5m typical). Returns VWAP series aligned with candles.
export function sessionVwap(candles: Candle[]): number[] {
  const out: number[] = [];
  let cumPV = 0;
  let cumV = 0;
  let currentSession: string | null = null;
  for (const c of candles) {
    const session = sessionKey(c.time);
    if (session !== currentSession) {
      cumPV = 0;
      cumV = 0;
      currentSession = session;
    }
    const typical = (c.high + c.low + c.close) / 3;
    cumPV += typical * c.volume;
    cumV += c.volume;
    out.push(cumV > 0 ? cumPV / cumV : c.close);
  }
  return out;
}

// Calendar date in America/New_York (DST-aware). Used to anchor the session.
const ET_DATE_FMT = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/New_York",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

function sessionKey(timeMs: number): string {
  const parts = ET_DATE_FMT.formatToParts(new Date(timeMs));
  let y = "", m = "", d = "";
  for (const p of parts) {
    if (p.type === "year") y = p.value;
    else if (p.type === "month") m = p.value;
    else if (p.type === "day") d = p.value;
  }
  return `${y}-${m}-${d}`;
}

export function openingRange(candles: Candle[]): { high: number; low: number } | null {
  if (!candles.length) return null;
  const lastSession = sessionKey(candles[candles.length - 1].time);
  const todays = candles.filter((c) => sessionKey(c.time) === lastSession);
  // First 30 min ≈ first 6 bars of 5m candles.
  const opening = todays.slice(0, 6);
  if (opening.length === 0) return null;
  return {
    high: Math.max(...opening.map((c) => c.high)),
    low: Math.min(...opening.map((c) => c.low)),
  };
}

export function todaysCandles(candles: Candle[]): Candle[] {
  if (!candles.length) return [];
  const lastSession = sessionKey(candles[candles.length - 1].time);
  return candles.filter((c) => sessionKey(c.time) === lastSession);
}

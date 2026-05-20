import { describe, it, expect } from "vitest";
import { sessionVwap, openingRange, todaysCandles } from "./vwap";
import type { Candle } from "@/lib/types";

// Build a sequence of 5-minute candles at known UTC times.
function makeCandles(times: string[]): Candle[] {
  return times.map((iso, i) => ({
    time: new Date(iso).getTime(),
    open: 100 + i,
    high: 101 + i,
    low: 99 + i,
    close: 100.5 + i,
    volume: 1_000_000,
  }));
}

describe("sessionVwap", () => {
  it("resets cumulative sums at ET midnight (UTC -5 EST window)", () => {
    // Two ET sessions: 2026-01-15 (Thu) and 2026-01-16 (Fri). EST = UTC-5.
    // First session bars at 14:30 / 14:35 UTC (09:30 / 09:35 EST)
    // Second session bars at 14:30 / 14:35 UTC the next day.
    const candles = makeCandles([
      "2026-01-15T14:30:00Z",
      "2026-01-15T14:35:00Z",
      "2026-01-16T14:30:00Z",
    ]);
    const vwap = sessionVwap(candles);
    // First bar VWAP = typical of bar 0
    const t0 = (candles[0].high + candles[0].low + candles[0].close) / 3;
    expect(vwap[0]).toBeCloseTo(t0, 4);

    // Third bar starts a new ET session — VWAP should equal that bar's typical
    // price (cumulative sums were reset), NOT a continuation of bars 0+1.
    const t2 = (candles[2].high + candles[2].low + candles[2].close) / 3;
    expect(vwap[2]).toBeCloseTo(t2, 4);
  });

  it("handles DST: Mar 9 2026 (Mon, EDT) is a new session vs Mar 6 (Fri, EST)", () => {
    const candles = makeCandles([
      "2026-03-06T14:30:00Z", // Fri 09:30 EST
      "2026-03-09T13:30:00Z", // Mon 09:30 EDT
    ]);
    const vwap = sessionVwap(candles);
    const t1 = (candles[1].high + candles[1].low + candles[1].close) / 3;
    // Different session day → VWAP should reset to bar 1's typical price.
    expect(vwap[1]).toBeCloseTo(t1, 4);
  });
});

describe("openingRange", () => {
  it("uses first 6 bars of today's session for ORH/ORL", () => {
    // 8 bars within one ET session
    const candles = makeCandles([
      "2026-01-15T14:30:00Z",
      "2026-01-15T14:35:00Z",
      "2026-01-15T14:40:00Z",
      "2026-01-15T14:45:00Z",
      "2026-01-15T14:50:00Z",
      "2026-01-15T14:55:00Z",
      "2026-01-15T15:00:00Z",
      "2026-01-15T15:05:00Z",
    ]);
    const or = openingRange(candles);
    expect(or).not.toBeNull();
    // First 6 candles have highs 101..106, lows 99..104.
    expect(or!.high).toBe(106);
    expect(or!.low).toBe(99);
  });
});

describe("todaysCandles", () => {
  it("filters to only the most recent ET session", () => {
    const candles = makeCandles([
      "2026-01-15T14:30:00Z",
      "2026-01-15T15:30:00Z",
      "2026-01-16T14:30:00Z",
      "2026-01-16T15:30:00Z",
    ]);
    const today = todaysCandles(candles);
    expect(today).toHaveLength(2);
    expect(today[0].time).toBe(new Date("2026-01-16T14:30:00Z").getTime());
  });
});

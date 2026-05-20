import type { Candle } from "@/lib/types";

const DAY_MS = 24 * 60 * 60 * 1000;

// Generate synthetic OHLCV with controllable drift and noise.
// Useful for screener / plan tests — deterministic via seeded LCG.
export function syntheticCandles({
  start = new Date("2025-01-01T00:00:00Z").getTime(),
  count = 130,
  startPrice = 100,
  driftPerBar = 0.5,    // average move per bar (positive = uptrend)
  noise = 0.4,          // intraday range as % of price
  volume = 5_000_000,
  seed = 1,
}: Partial<{
  start: number;
  count: number;
  startPrice: number;
  driftPerBar: number;
  noise: number;
  volume: number;
  seed: number;
}>): Candle[] {
  let rng = seed;
  const rand = () => {
    // Simple LCG so test fixtures are deterministic across machines
    rng = (rng * 1664525 + 1013904223) % 2 ** 32;
    return rng / 2 ** 32;
  };

  let price = startPrice;
  const out: Candle[] = [];
  for (let i = 0; i < count; i++) {
    const open = price;
    const drift = driftPerBar + (rand() - 0.5) * driftPerBar * 2;
    const close = open + drift;
    const range = Math.max(0.5, close * (noise / 100));
    const high = Math.max(open, close) + rand() * range;
    const low = Math.min(open, close) - rand() * range;
    out.push({
      time: start + i * DAY_MS,
      open: round2(open),
      high: round2(high),
      low: round2(low),
      close: round2(close),
      volume: Math.floor(volume * (0.8 + rand() * 0.4)),
    });
    price = close;
  }
  return out;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

// A "perfect bullish" swing setup: strong uptrend, recent shallow pullback,
// high volume on the last bar.
export function bullishSwingFixture(): Candle[] {
  const base = syntheticCandles({
    count: 130,
    startPrice: 100,
    driftPerBar: 0.8,
    noise: 0.6,
    volume: 8_000_000,
    seed: 42,
  });
  // Bump volume on the most recent bar so volumeRatio scores well.
  const last = base[base.length - 1];
  base[base.length - 1] = { ...last, volume: Math.floor(last.volume * 1.8) };
  return base;
}

// A "wrong-side-of-SMA200" setup that should fail swing filters.
export function bearishFixture(): Candle[] {
  return syntheticCandles({
    count: 130,
    startPrice: 200,
    driftPerBar: -0.7,    // downtrend
    noise: 0.8,
    seed: 7,
  });
}

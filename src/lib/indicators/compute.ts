import { SMA, EMA, RSI, MACD, ATR, ADX, BollingerBands } from "technicalindicators";
import type { Candle, Indicators, MacdState, BollingerState } from "@/lib/types";

function last<T>(arr: T[]): T | undefined {
  return arr.length > 0 ? arr[arr.length - 1] : undefined;
}

function ensureNum(v: number | undefined, fallback = 0): number {
  return v !== undefined && Number.isFinite(v) ? v : fallback;
}

export function computeSMA(values: number[], period: number): number {
  if (values.length < period) return 0;
  return ensureNum(last(SMA.calculate({ period, values })));
}

export function computeEMA(values: number[], period: number): number {
  if (values.length < period) return 0;
  return ensureNum(last(EMA.calculate({ period, values })));
}

export function computeRSI(values: number[], period = 14): number {
  if (values.length < period + 1) return 50;
  return ensureNum(last(RSI.calculate({ period, values })), 50);
}

export function computeMACD(values: number[]): MacdState {
  if (values.length < 35) {
    return { macd: 0, signal: 0, histogram: 0, bullishCrossBarsAgo: null };
  }
  const series = MACD.calculate({
    values,
    fastPeriod: 12,
    slowPeriod: 26,
    signalPeriod: 9,
    SimpleMAOscillator: false,
    SimpleMASignal: false,
  });
  const tail = series.slice(-10);
  let crossBars: number | null = null;
  for (let i = tail.length - 1; i > 0; i--) {
    const prev = tail[i - 1];
    const cur = tail[i];
    if (
      prev.MACD != null && prev.signal != null &&
      cur.MACD != null && cur.signal != null &&
      prev.MACD <= prev.signal && cur.MACD > cur.signal
    ) {
      crossBars = tail.length - 1 - i;
      break;
    }
  }
  const lastBar = last(series);
  return {
    macd: ensureNum(lastBar?.MACD),
    signal: ensureNum(lastBar?.signal),
    histogram: ensureNum(lastBar?.histogram),
    bullishCrossBarsAgo: crossBars,
  };
}

export function computeATR(candles: Candle[], period = 14): number {
  if (candles.length < period + 1) return 0;
  const high = candles.map((c) => c.high);
  const low = candles.map((c) => c.low);
  const close = candles.map((c) => c.close);
  return ensureNum(last(ATR.calculate({ high, low, close, period })));
}

export function computeADX(candles: Candle[], period = 14): number {
  if (candles.length < period * 2) return 0;
  const high = candles.map((c) => c.high);
  const low = candles.map((c) => c.low);
  const close = candles.map((c) => c.close);
  const series = ADX.calculate({ high, low, close, period });
  return ensureNum(last(series)?.adx);
}

export function computeBollinger(values: number[], period = 20, mult = 2): BollingerState {
  if (values.length < period) {
    return { upper: 0, middle: 0, lower: 0, pctB: 0.5 };
  }
  const series = BollingerBands.calculate({ period, values, stdDev: mult });
  const b = last(series);
  if (!b) return { upper: 0, middle: 0, lower: 0, pctB: 0.5 };
  const price = last(values) ?? 0;
  const range = b.upper - b.lower;
  const pctB = range > 0 ? (price - b.lower) / range : 0.5;
  return { upper: b.upper, middle: b.middle, lower: b.lower, pctB };
}

export function computeIndicators(candles: Candle[]): Indicators {
  const closes = candles.map((c) => c.close);
  const volumes = candles.map((c) => c.volume);
  const lastVol = last(volumes) ?? 0;
  const avgVol20 = volumes.length >= 21
    ? volumes.slice(-21, -1).reduce((a, b) => a + b, 0) / 20
    : volumes.reduce((a, b) => a + b, 0) / Math.max(1, volumes.length);
  return {
    sma20: computeSMA(closes, 20),
    sma50: computeSMA(closes, 50),
    sma200: computeSMA(closes, 200),
    ema9: computeEMA(closes, 9),
    ema20: computeEMA(closes, 20),
    rsi14: computeRSI(closes, 14),
    atr14: computeATR(candles, 14),
    adx14: computeADX(candles, 14),
    macd: computeMACD(closes),
    bb: computeBollinger(closes, 20, 2),
    volumeRatio: avgVol20 > 0 ? lastVol / avgVol20 : 1,
  };
}

export function higherHighsLows(candles: Candle[], lookback = 10): { hh: number; hl: number } {
  const slice = candles.slice(-lookback);
  let hh = 0;
  let hl = 0;
  for (let i = 1; i < slice.length; i++) {
    if (slice[i].high > slice[i - 1].high) hh++;
    if (slice[i].low > slice[i - 1].low) hl++;
  }
  return { hh, hl };
}

export function recentResistance(candles: Candle[], lookback = 60): number | null {
  const slice = candles.slice(-lookback);
  if (!slice.length) return null;
  const currentPrice = slice[slice.length - 1].close;
  let best: number | null = null;
  for (const c of slice) {
    if (c.high > currentPrice && (best === null || c.high < best)) {
      best = c.high;
    }
  }
  return best;
}

export function recentSwingLow(candles: Candle[], lookback = 10): number {
  const slice = candles.slice(-lookback);
  return slice.length ? Math.min(...slice.map((c) => c.low)) : 0;
}

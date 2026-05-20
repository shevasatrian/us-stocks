import type { Candle, Indicators } from "@/lib/types";
import { computeIndicators } from "@/lib/indicators/compute";
import { sessionVwap, openingRange, todaysCandles } from "@/lib/indicators/vwap";
import { clamp } from "@/lib/utils";

export type DayEval = {
  pass: boolean;
  score: number;
  reasons: string[];
  indicators: Indicators;
  intraday: Candle[];
  vwap: number;
  orh: number | null;
  orl: number | null;
};

export function evaluateDay(
  intraday5m: Candle[],
  dailyCandles: Candle[],
): DayEval | null {
  if (intraday5m.length < 20 || dailyCandles.length < 20) return null;

  const ind = computeIndicators(dailyCandles);
  const today = todaysCandles(intraday5m);
  if (today.length < 6) return null;

  const vwapSeries = sessionVwap(intraday5m);
  const todayVwapStart = intraday5m.length - today.length;
  const todayVwap = vwapSeries.slice(todayVwapStart);
  const currentPrice = today[today.length - 1].close;
  const currentVwap = todayVwap[todayVwap.length - 1] ?? currentPrice;
  const or = openingRange(intraday5m);
  const orh = or?.high ?? null;
  const orl = or?.low ?? null;

  // Pre-market gap: today's first bar open vs yesterday's daily close
  const prevDaily = dailyCandles[dailyCandles.length - 2];
  const todayFirstOpen = today[0].open;
  const gap = prevDaily ? (todayFirstOpen - prevDaily.close) / prevDaily.close : 0;

  // 5m closes for indicator on intraday
  const close5m = today.map((c) => c.close);
  const rsi5m = ind.rsi14; // rough proxy — daily RSI used as fallback
  // We compute a quick intraday RSI inline from closes if we have enough bars
  let rsi5mTrue = rsi5m;
  if (close5m.length >= 15) {
    // simple Wilder's RSI
    let gains = 0, losses = 0;
    for (let i = 1; i < close5m.length; i++) {
      const d = close5m[i] - close5m[i - 1];
      if (d > 0) gains += d; else losses += -d;
    }
    const n = close5m.length - 1;
    const avgG = gains / n;
    const avgL = losses / n;
    if (avgL === 0) rsi5mTrue = 100;
    else {
      const rs = avgG / avgL;
      rsi5mTrue = 100 - 100 / (1 + rs);
    }
  }

  // Daily ATR%
  const dailyAtrPct = ind.atr14 / Math.max(currentPrice, 1);

  // Cumulative today volume
  const todayVol = today.reduce((a, c) => a + c.volume, 0);
  // Same-time average over last 5 sessions (rough): use total daily vol / 78 bars * elapsed bars
  // Simpler: average of last 5 daily volumes, scaled to fraction of session elapsed.
  const last5DailyVol = dailyCandles.slice(-6, -1).map((c) => c.volume);
  const avg5dDaily = last5DailyVol.length ? last5DailyVol.reduce((a, b) => a + b, 0) / last5DailyVol.length : 0;
  const sessionFraction = clamp(today.length / 78, 0.05, 1); // 78 5m bars in 6.5h session
  const expectedSoFar = avg5dDaily * sessionFraction;
  const volRatio = expectedSoFar > 0 ? todayVol / expectedSoFar : 1;

  // Hard filters
  const filters = [
    { ok: gap >= 0.01 && gap <= 0.08, why: "gap-up 1-8%" },
    { ok: currentPrice > currentVwap && currentPrice > ind.ema9, why: "price > VWAP and > EMA9" },
    { ok: rsi5mTrue >= 55 && rsi5mTrue <= 75, why: "RSI in momentum range" },
    { ok: volRatio >= 1.2, why: "above-average session volume" },
    { ok: dailyAtrPct >= 0.02, why: "ATR% >= 2%" },
  ];

  if (!filters.every((f) => f.ok)) {
    return { pass: false, score: 0, reasons: [], indicators: ind, intraday: intraday5m, vwap: currentVwap, orh, orl };
  }

  const reasons: string[] = [];
  let score = 0;

  // 1. Hold above VWAP last 6 bars (25)
  const tail6 = today.slice(-6);
  const heldVwap = tail6.every((c, i) => c.close > (todayVwap[todayVwap.length - 6 + i] ?? 0));
  if (heldVwap) {
    score += 25;
    reasons.push("Held above VWAP for 30 min");
  }

  // 2. Break of opening range high last 3 bars (25)
  if (orh != null) {
    const tail3 = today.slice(-3);
    const broke = tail3.some((c) => c.close > orh);
    if (broke) {
      score += 25;
      reasons.push("Broke opening range high");
    }
  }

  // 3. EMA9 > EMA20 and rising (15)
  if (ind.ema9 > ind.ema20) {
    score += 15;
    reasons.push("EMA9 > EMA20 (bullish stack)");
  }

  // 4. Volume surge: last bar vol > 2x avg 5m bar (15)
  const avg5mVol = today.reduce((a, c) => a + c.volume, 0) / today.length;
  const lastBarVol = today[today.length - 1].volume;
  if (avg5mVol > 0 && lastBarVol / avg5mVol >= 2) {
    score += 15;
    reasons.push(`Volume surge on last bar (${(lastBarVol / avg5mVol).toFixed(1)}x)`);
  }

  // 5. Gap up sweet spot 2-5% (10)
  if (gap >= 0.02 && gap <= 0.05) {
    score += 10;
    reasons.push(`Gap up ${(gap * 100).toFixed(1)}%`);
  } else if (gap >= 0.01 && gap < 0.02) {
    score += 5;
  }

  // 6. RSI 60-70 sweet spot (10)
  if (rsi5mTrue >= 60 && rsi5mTrue <= 70) {
    score += 10;
    reasons.push(`Momentum RSI ${rsi5mTrue.toFixed(0)}`);
  } else if (rsi5mTrue >= 55 && rsi5mTrue < 60) {
    score += 5;
  }

  return {
    pass: true,
    score: Math.round(score),
    reasons,
    indicators: { ...ind, vwap: currentVwap },
    intraday: intraday5m,
    vwap: currentVwap,
    orh,
    orl,
  };
}

import type { Candle, Indicators } from "@/lib/types";
import { computeIndicators, higherHighsLows } from "@/lib/indicators/compute";
import { clamp } from "@/lib/utils";

export type SwingEval = {
  pass: boolean;
  score: number;
  reasons: string[];
  indicators: Indicators;
  candles: Candle[];
};

export function evaluateSwing(candles: Candle[]): SwingEval | null {
  if (candles.length < 60) return null;
  const ind = computeIndicators(candles);
  const last = candles[candles.length - 1];
  const close = last.close;

  // Hard filters
  const filters = [
    { ok: close > ind.sma20 && ind.sma20 > ind.sma50, why: "trend alignment (close > SMA20 > SMA50)" },
    { ok: close > ind.sma200, why: "above SMA200" },
    { ok: ind.rsi14 >= 50 && ind.rsi14 <= 72, why: "RSI in bullish range" },
    { ok: ind.adx14 >= 20, why: "ADX shows trend strength" },
  ];
  // Liquidity: 20d avg dollar-volume > $20M
  const avg20Vol = candles.slice(-21, -1).reduce((a, c) => a + c.volume, 0) / 20;
  const avgDollarVol = avg20Vol * close;
  filters.push({ ok: avgDollarVol > 20_000_000, why: "adequate liquidity" });
  // Within 15% of 52-week high
  const lookback = candles.slice(-252);
  const yearHigh = Math.max(...lookback.map((c) => c.high));
  const distFromHigh = (yearHigh - close) / yearHigh;
  filters.push({ ok: distFromHigh <= 0.15, why: "near 52-week high" });

  if (!filters.every((f) => f.ok)) {
    return { pass: false, score: 0, reasons: [], indicators: ind, candles };
  }

  // Scoring
  const reasons: string[] = [];
  let score = 0;

  // 1. MACD bullish cross within last 3 bars (25)
  if (ind.macd.bullishCrossBarsAgo !== null && ind.macd.bullishCrossBarsAgo <= 3) {
    const w = 25 * Math.max(0, (4 - ind.macd.bullishCrossBarsAgo) / 4);
    score += w;
    if (w > 5) {
      reasons.push(
        ind.macd.bullishCrossBarsAgo === 0
          ? "MACD bullish cross today"
          : `MACD bullish cross ${ind.macd.bullishCrossBarsAgo} bar(s) ago`,
      );
    }
  }

  // 2. Price > SMA20 by < 5% (not extended) (15)
  if (ind.sma20 > 0) {
    const pctAbove = (close - ind.sma20) / ind.sma20;
    if (pctAbove > 0) {
      const w = 15 * (1 - clamp(pctAbove / 0.1, 0, 1));
      score += w;
      if (w > 5) reasons.push(`Near SMA20 (+${(pctAbove * 100).toFixed(1)}%)`);
    }
  }

  // 3. Volume ratio vs 20d avg (15)
  {
    const w = 15 * clamp((ind.volumeRatio - 1) / 1.5, 0, 1);
    score += w;
    if (w > 5) reasons.push(`Volume ${((ind.volumeRatio - 1) * 100).toFixed(0)}% vs 20d avg`);
  }

  // 4. ADX strength (15)
  {
    const w = 15 * clamp((ind.adx14 - 20) / 25, 0, 1);
    score += w;
    if (w > 5) reasons.push(`Strong trend (ADX ${ind.adx14.toFixed(0)})`);
  }

  // 5. Distance from 52w high (10)
  {
    const w = 10 * (1 - clamp(distFromHigh / 0.15, 0, 1));
    score += w;
    if (w > 5) reasons.push(`Within ${(distFromHigh * 100).toFixed(1)}% of 52w high`);
  }

  // 6. HH/HL pattern (10)
  {
    const { hh, hl } = higherHighsLows(candles, 10);
    let w = 0;
    if (hh >= 3 && hl >= 3) w = 10;
    else w = Math.min(10, ((hh + hl) / 6) * 10);
    score += w;
    if (w >= 8) reasons.push("Higher highs & higher lows");
  }

  // 7. %B sweet spot 0.5–0.85 (tent peak 0.7) (10)
  {
    const pctB = ind.bb.pctB;
    let w = 0;
    if (pctB >= 0.5 && pctB <= 0.85) {
      const dist = Math.abs(pctB - 0.7);
      w = 10 * (1 - dist / 0.2);
    }
    score += w;
    if (w > 5) reasons.push(`Bollinger %B at ${pctB.toFixed(2)}`);
  }

  return {
    pass: true,
    score: Math.round(score),
    reasons,
    indicators: ind,
    candles,
  };
}

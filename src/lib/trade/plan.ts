import type { Candle, Indicators, TradePlan } from "@/lib/types";
import { recentResistance, recentSwingLow } from "@/lib/indicators/compute";

export function buildSwingPlan(candles: Candle[], indicators: Indicators): TradePlan {
  const last = candles[candles.length - 1];
  const entry = last.close;
  const entryType: "pullback" | "breakout" =
    entry < indicators.ema20 * 1.02 ? "pullback" : "breakout";
  const swingLow = recentSwingLow(candles, 10);
  const atrStop = entry - indicators.atr14 * 1.5;
  const stopPrice = Math.max(swingLow, atrStop);
  const stopBasis: "swing_low" | "atr" = swingLow > atrStop ? "swing_low" : "atr";
  const risk = Math.max(0.01, entry - stopPrice);

  const t1 = entry + risk * 1.5;
  const t2 = entry + risk * 3;
  const resistance = recentResistance(candles, 60);
  const t3 = resistance ?? entry + risk * 5;
  const targetBasis: "rr" | "resistance" = resistance != null ? "resistance" : "rr";

  let durationDays = 3;
  let durationLabel = "few days";
  if (indicators.adx14 >= 40) { durationDays = 15; durationLabel = "2-3 weeks"; }
  else if (indicators.adx14 >= 30) { durationDays = 10; durationLabel = "~2 weeks"; }
  else if (indicators.adx14 >= 20) { durationDays = 5; durationLabel = "~1 week"; }

  return {
    style: "swing",
    entry: {
      type: entryType,
      price: round2(entry),
      note:
        entryType === "pullback"
          ? `Pullback to EMA20 ~${round2(indicators.ema20)} ideal; current ${round2(entry)}`
          : `Breakout setup; enter at ${round2(entry)} or on close above`,
    },
    stop: { price: round2(stopPrice), basis: stopBasis, rMultiple: 1 },
    targets: {
      t1: round2(t1),
      t2: round2(t2),
      t3: round2(t3),
      basis: targetBasis,
    },
    expectedDurationDays: durationDays,
    expectedDurationLabel: durationLabel,
  };
}

export function buildDayPlan(
  currentPrice: number,
  vwap: number,
  orh: number | null,
  orl: number | null,
): TradePlan {
  const entry = currentPrice;
  const brokeORH = orh != null && currentPrice > orh;
  const entryType: "pullback" | "breakout" = brokeORH ? "breakout" : "pullback";

  // Stop: tighter of (VWAP - 0.3%) or opening-range low
  const vwapStop = vwap * 0.997;
  const stopPrice = orl != null ? Math.max(vwapStop, orl) : vwapStop;
  const stopBasis: "vwap" | "swing_low" =
    orl != null && orl >= vwapStop ? "swing_low" : "vwap";
  const risk = Math.max(0.01, entry - stopPrice);
  const t1 = entry + risk * 1;
  const t2 = entry + risk * 2;
  const t3 = entry + risk * 3;

  return {
    style: "day",
    entry: {
      type: entryType,
      price: round2(entry),
      note:
        entryType === "breakout"
          ? `Above ORH ${round2(orh ?? 0)}; hold above VWAP ${round2(vwap)}`
          : `Pullback to VWAP ${round2(vwap)} for entry`,
    },
    stop: { price: round2(stopPrice), basis: stopBasis, rMultiple: 1 },
    targets: { t1: round2(t1), t2: round2(t2), t3: round2(t3), basis: "rr" },
    expectedDurationDays: 0,
    expectedDurationLabel: "intraday",
  };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

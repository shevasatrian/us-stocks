import type { BullishPick, TradeStyle } from "@/lib/types";
import { DAY_TRADE_FOCUS, SWING_FOCUS, SYMBOL_MAP } from "@/lib/universe/tickers";
import { getCandles, getQuote } from "@/lib/yahoo/client";
import { evaluateSwing } from "@/lib/screener/swing";
import { evaluateDay } from "@/lib/screener/day";
import { buildSwingPlan, buildDayPlan } from "@/lib/trade/plan";
import { batched } from "@/lib/screener/concurrency";
import { cached, TTL } from "@/lib/cache";

export async function screenBullish(
  style: TradeStyle,
  limit = 10,
): Promise<BullishPick[]> {
  return cached(`screener:${style}:${limit}`, TTL.screener, () =>
    style === "day" ? screenDay(limit) : screenSwing(limit),
  );
}

async function screenSwing(limit: number): Promise<BullishPick[]> {
  const symbols = SWING_FOCUS;
  const candlesArr = await batched(symbols, 8, (s) =>
    getCandles(s, { interval: "1d", range: "1y" }),
  );

  const evaluated: { symbol: string; ev: ReturnType<typeof evaluateSwing> }[] = [];
  for (let i = 0; i < symbols.length; i++) {
    const candles = candlesArr[i];
    if (!candles) continue;
    const ev = evaluateSwing(candles);
    if (ev && ev.pass) evaluated.push({ symbol: symbols[i], ev });
  }

  evaluated.sort((a, b) => (b.ev?.score ?? 0) - (a.ev?.score ?? 0));
  const top = evaluated.slice(0, limit);

  const picks: BullishPick[] = [];
  await Promise.all(
    top.map(async ({ symbol, ev }) => {
      if (!ev) return;
      try {
        const quote = await getQuote(symbol);
        const plan = buildSwingPlan(ev.candles, ev.indicators);
        picks.push({
          symbol,
          name: SYMBOL_MAP[symbol]?.name ?? quote.name ?? symbol,
          quote,
          score: ev.score,
          reasons: ev.reasons,
          indicators: ev.indicators,
          plan,
        });
      } catch {
        /* skip on quote error */
      }
    }),
  );
  picks.sort((a, b) => b.score - a.score);
  return picks;
}

async function screenDay(limit: number): Promise<BullishPick[]> {
  const symbols = DAY_TRADE_FOCUS;
  // Fetch intraday 5m (last 5 days) and daily (3mo) in parallel for each symbol.
  const data = await batched(symbols, 6, async (s) => {
    const [intraday, daily] = await Promise.all([
      getCandles(s, { interval: "5m", range: "5d" }),
      getCandles(s, { interval: "1d", range: "3mo" }),
    ]);
    return { intraday, daily };
  });

  const evaluated: {
    symbol: string;
    ev: ReturnType<typeof evaluateDay>;
  }[] = [];
  for (let i = 0; i < symbols.length; i++) {
    const d = data[i];
    if (!d) continue;
    const ev = evaluateDay(d.intraday, d.daily);
    if (ev && ev.pass) evaluated.push({ symbol: symbols[i], ev });
  }
  evaluated.sort((a, b) => (b.ev?.score ?? 0) - (a.ev?.score ?? 0));
  const top = evaluated.slice(0, limit);

  const picks: BullishPick[] = [];
  await Promise.all(
    top.map(async ({ symbol, ev }) => {
      if (!ev) return;
      try {
        const quote = await getQuote(symbol);
        const plan = buildDayPlan(quote.price, ev.vwap, ev.orh, ev.orl);
        picks.push({
          symbol,
          name: SYMBOL_MAP[symbol]?.name ?? quote.name ?? symbol,
          quote,
          score: ev.score,
          reasons: ev.reasons,
          indicators: ev.indicators,
          plan,
        });
      } catch {
        /* skip */
      }
    }),
  );
  picks.sort((a, b) => b.score - a.score);
  return picks;
}

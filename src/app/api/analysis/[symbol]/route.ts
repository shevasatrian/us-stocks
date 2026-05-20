import { NextResponse } from "next/server";
import { getCandles, getQuote, getNews } from "@/lib/yahoo/client";
import { computeIndicators } from "@/lib/indicators/compute";
import { evaluateSwing } from "@/lib/screener/swing";
import { evaluateDay } from "@/lib/screener/day";
import { buildSwingPlan, buildDayPlan } from "@/lib/trade/plan";
import { scoreNewsSmart } from "@/lib/sentiment/llm";
import type { AnalysisReport, TradeStyle } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  req: Request,
  ctx: { params: Promise<{ symbol: string }> },
) {
  const { symbol } = await ctx.params;
  const url = new URL(req.url);
  const style: TradeStyle = url.searchParams.get("style") === "day" ? "day" : "swing";
  const sym = symbol.toUpperCase();

  try {
    const [daily, intraday, quote, news] = await Promise.all([
      getCandles(sym, { interval: "1d", range: "1y" }),
      style === "day"
        ? getCandles(sym, { interval: "5m", range: "5d" })
        : Promise.resolve([]),
      getQuote(sym),
      getNews(sym),
    ]);

    const indicators = computeIndicators(daily);
    const sentiment = await scoreNewsSmart(sym, news);

    let plan;
    let reasons: string[] = [];
    let score = 0;
    if (style === "day") {
      const ev = evaluateDay(intraday, daily);
      if (ev) {
        reasons = ev.reasons;
        score = ev.score;
        plan = buildDayPlan(quote.price, ev.vwap, ev.orh, ev.orl);
      } else {
        plan = buildDayPlan(quote.price, quote.price, null, null);
      }
    } else {
      const ev = evaluateSwing(daily);
      if (ev) {
        reasons = ev.reasons;
        score = ev.score;
      }
      plan = buildSwingPlan(daily, indicators);
    }

    const report: AnalysisReport = {
      symbol: sym,
      name: quote.name,
      quote,
      score,
      reasons,
      indicators,
      plan,
      sentiment,
      news,
    };
    return NextResponse.json(report);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : String(err) },
      { status: 502 },
    );
  }
}

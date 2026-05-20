import { NextResponse } from "next/server";
import { getCandles, type CandleOpts } from "@/lib/yahoo/client";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const VALID_INTERVALS = new Set([
  "1m", "2m", "5m", "15m", "30m", "60m", "90m", "1h", "1d", "5d", "1wk", "1mo", "3mo",
]);
const VALID_RANGES = new Set([
  "1d", "5d", "1mo", "3mo", "6mo", "1y", "2y", "5y", "10y", "ytd", "max",
]);

export async function GET(
  req: Request,
  ctx: { params: Promise<{ symbol: string }> },
) {
  const { symbol } = await ctx.params;
  const url = new URL(req.url);
  const interval = url.searchParams.get("interval") || "1d";
  const range = url.searchParams.get("range") || "3mo";
  if (!VALID_INTERVALS.has(interval) || !VALID_RANGES.has(range)) {
    return NextResponse.json({ error: "invalid interval or range" }, { status: 400 });
  }
  try {
    const candles = await getCandles(symbol.toUpperCase(), {
      interval: interval as NonNullable<CandleOpts["interval"]>,
      range: range as NonNullable<CandleOpts["range"]>,
    });
    return NextResponse.json(candles);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : String(err) },
      { status: 502 },
    );
  }
}

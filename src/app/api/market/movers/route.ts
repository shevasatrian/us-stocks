import { NextResponse } from "next/server";
import { getQuotes } from "@/lib/yahoo/client";
import { DAY_TRADE_FOCUS } from "@/lib/universe/tickers";
import { cached, TTL } from "@/lib/cache";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const quotes = await cached("movers:all", TTL.marketOverview, () =>
      getQuotes(DAY_TRADE_FOCUS),
    );
    const sortedByChange = [...quotes].sort((a, b) => b.changePct - a.changePct);
    const sortedByVolume = [...quotes].sort((a, b) => b.volume - a.volume);
    return NextResponse.json({
      gainers: sortedByChange.slice(0, 8),
      losers: sortedByChange.slice(-8).reverse(),
      active: sortedByVolume.slice(0, 8),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : String(err) },
      { status: 502 },
    );
  }
}

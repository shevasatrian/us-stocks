import { NextResponse } from "next/server";
import { screenBullish } from "@/lib/screener/bullish";
import { getMarketState } from "@/lib/market/state";
import { bust } from "@/lib/cache";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(req: Request) {
  const url = new URL(req.url);
  const style = (url.searchParams.get("style") || "swing") === "day" ? "day" : "swing";
  const limit = Math.min(Math.max(Number(url.searchParams.get("limit")) || 10, 1), 25);
  if (url.searchParams.get("refresh") === "1") {
    bust(`screener:${style}:`);
  }
  try {
    const marketState = getMarketState();
    const picks = await screenBullish(style, limit);
    return NextResponse.json({ marketState, picks });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : String(err) },
      { status: 502 },
    );
  }
}

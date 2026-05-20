import { NextResponse } from "next/server";
import { getQuotes } from "@/lib/yahoo/client";
import { INDEX_ETFS, VIX_SYMBOL } from "@/lib/universe/tickers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const symbols = [...INDEX_ETFS, VIX_SYMBOL];
    const quotes = await getQuotes(symbols);
    return NextResponse.json(quotes, {
      headers: { "Cache-Control": "private, max-age=15" },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : String(err) },
      { status: 502 },
    );
  }
}

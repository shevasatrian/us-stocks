import { NextResponse } from "next/server";
import { getQuote } from "@/lib/yahoo/client";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ symbol: string }> },
) {
  const { symbol } = await ctx.params;
  try {
    const quote = await getQuote(symbol.toUpperCase());
    return NextResponse.json(quote, {
      headers: { "Cache-Control": "private, max-age=15" },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : String(err) },
      { status: 502 },
    );
  }
}

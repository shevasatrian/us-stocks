import { NextResponse } from "next/server";
import { getQuotes } from "@/lib/yahoo/client";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const symbolsParam = url.searchParams.get("symbols") || "";
  const symbols = symbolsParam.split(",").map((s) => s.trim().toUpperCase()).filter(Boolean);
  if (!symbols.length) {
    return NextResponse.json({ error: "no symbols" }, { status: 400 });
  }
  try {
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

import { NextResponse } from "next/server";
import { searchSymbols } from "@/lib/yahoo/client";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const q = url.searchParams.get("q") || "";
  if (q.length < 1) return NextResponse.json([]);
  try {
    const hits = await searchSymbols(q);
    return NextResponse.json(hits);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : String(err) },
      { status: 502 },
    );
  }
}

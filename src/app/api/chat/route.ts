import { NextResponse } from "next/server";
import { z } from "zod";
import { parseIntent } from "@/lib/ai/intent";
import { screenBullish } from "@/lib/screener/bullish";
import { getNews } from "@/lib/yahoo/client";
import { getProvider } from "@/lib/ai/providers";
import { checkRateLimit } from "@/lib/ratelimit";
import type { ChatMsg } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

// Keep at most this many prior messages in the request to bound token cost.
const MAX_HISTORY = 10;

const Schema = z.object({
  messages: z.array(
    z.object({
      role: z.enum(["user", "assistant"]),
      content: z.string(),
    }),
  ),
  style: z.enum(["day", "swing", "auto"]).optional(),
});

export async function POST(req: Request) {
  // Rate limit: 30 chats per minute globally. Bounds runaway loops.
  const rl = checkRateLimit("chat", 30, 60_000);
  if (!rl.ok) {
    return NextResponse.json(
      { error: `Rate limit exceeded. Try again in ${rl.retryAfterSec}s.` },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } },
    );
  }

  let body: z.infer<typeof Schema>;
  try {
    body = Schema.parse(await req.json());
  } catch (err) {
    return NextResponse.json(
      { error: "invalid request", detail: err instanceof Error ? err.message : String(err) },
      { status: 400 },
    );
  }

  let provider;
  try {
    provider = getProvider();
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : String(err) },
      { status: 500 },
    );
  }

  const latest = body.messages[body.messages.length - 1];
  if (!latest || latest.role !== "user") {
    return NextResponse.json({ error: "last message must be from user" }, { status: 400 });
  }
  const userMessage = latest.content;
  // Truncate history to last MAX_HISTORY turns (excluding the current user message).
  const priorAll = body.messages.slice(0, -1);
  const history: ChatMsg[] = priorAll.slice(-MAX_HISTORY);

  const style =
    body.style && body.style !== "auto"
      ? body.style
      : parseIntent(userMessage).style;

  try {
    const picks = await screenBullish(style, 8);
    const top4 = picks.slice(0, 4);
    const newsEntries = await Promise.all(
      top4.map(async (p) => [p.symbol, await getNews(p.symbol, 4)] as const),
    );
    const newsMap = Object.fromEntries(newsEntries);
    return provider.stream({ history, userMessage, picks, news: newsMap });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : String(err) },
      { status: 502 },
    );
  }
}

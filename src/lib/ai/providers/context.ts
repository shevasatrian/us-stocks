import type { BullishPick, NewsItem } from "@/lib/types";
import type { StreamArgs } from "./types";

function round2(n: number) {
  return Math.round(n * 100) / 100;
}

export function compactPicks(picks: BullishPick[]) {
  return picks.map((p) => ({
    symbol: p.symbol,
    style: p.plan.style,
    score: p.score,
    price: p.quote.price,
    reasons: p.reasons,
    plan: {
      entry: p.plan.entry.price,
      stop: p.plan.stop.price,
      targets: [p.plan.targets.t1, p.plan.targets.t2, p.plan.targets.t3],
      expectedDurationDays: p.plan.expectedDurationDays,
    },
    indicators: {
      rsi14: round2(p.indicators.rsi14),
      adx14: round2(p.indicators.adx14),
      macdHist: round2(p.indicators.macd.histogram),
      sma20: round2(p.indicators.sma20),
      sma50: round2(p.indicators.sma50),
      volumeRatio: round2(p.indicators.volumeRatio),
    },
  }));
}

function compactNews(news: Record<string, NewsItem[]>) {
  return Object.fromEntries(
    Object.entries(news).map(([sym, items]) => [
      sym,
      items.slice(0, 4).map((n) => ({
        title: n.title,
        publisher: n.publisher,
        at: n.publishedAt,
      })),
    ]),
  );
}

export type ContextParts = {
  screenerBlock: string;
  newsBlock: string;
  userBlock: string;
  combinedUserText: string;
};

export function buildContextParts(args: StreamArgs): ContextParts {
  const screenerBlock = `SCREENER_CONTEXT:\n${JSON.stringify(
    compactPicks(args.picks),
    null,
    2,
  )}`;
  const newsBlock = `NEWS_CONTEXT:\n${JSON.stringify(
    compactNews(args.news),
    null,
    2,
  )}`;
  const userBlock = `USER_QUERY:\n${args.userMessage}`;
  return {
    screenerBlock,
    newsBlock,
    userBlock,
    combinedUserText: `${screenerBlock}\n\n${newsBlock}\n\n${userBlock}`,
  };
}

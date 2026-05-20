import Link from "next/link";
import { notFound } from "next/navigation";
import { getQuote, getCandles, getNews, getEarnings } from "@/lib/yahoo/client";
import { computeIndicators } from "@/lib/indicators/compute";
import { evaluateSwing } from "@/lib/screener/swing";
import { evaluateDay } from "@/lib/screener/day";
import { buildSwingPlan, buildDayPlan } from "@/lib/trade/plan";
import { scoreNewsSmart } from "@/lib/sentiment/llm";
import { fmtPrice, fmtPct, fmtVolume, fmtMarketCap } from "@/lib/formatters";
import { StockChart } from "@/components/StockChart";
import { TradePlanCard } from "@/components/TradePlanCard";
import { NewsFeed } from "@/components/NewsFeed";
import { IndicatorBadges } from "@/components/IndicatorBadges";
import { EarningsBadge } from "@/components/EarningsBadge";
import { PositionSizerForm } from "@/components/PositionSizer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function StockPage({
  params,
}: {
  params: Promise<{ symbol: string }>;
}) {
  const { symbol } = await params;
  const sym = symbol.toUpperCase();

  let quote, daily, intraday, news, earnings;
  try {
    [quote, daily, intraday, news, earnings] = await Promise.all([
      getQuote(sym),
      getCandles(sym, { interval: "1d", range: "6mo" }),
      getCandles(sym, { interval: "5m", range: "5d" }),
      getNews(sym),
      getEarnings(sym),
    ]);
  } catch {
    notFound();
  }

  if (!quote?.symbol || !daily.length) notFound();

  const indicators = computeIndicators(daily);
  const sentiment = await scoreNewsSmart(sym, news);
  const swingEval = evaluateSwing(daily);
  const dayEval = evaluateDay(intraday, daily);
  const swingPlan = buildSwingPlan(daily, indicators);
  const dayPlan = dayEval
    ? buildDayPlan(quote.price, dayEval.vwap, dayEval.orh, dayEval.orl)
    : buildDayPlan(quote.price, quote.price, null, null);

  const positive = quote.changePct >= 0;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-baseline gap-3 border-b border-[var(--border)] pb-4">
        <h1 className="text-2xl font-bold font-mono">{quote.symbol}</h1>
        <div className="text-sm text-[var(--foreground-muted)]">{quote.name}</div>
        <div className="ml-auto flex items-baseline gap-3">
          <div className="text-2xl font-semibold">{fmtPrice(quote.price)}</div>
          <div className={positive ? "text-[var(--bull)] text-base" : "text-[var(--bear)] text-base"}>
            {fmtPct(quote.changePct)} ({fmtPrice(quote.change)})
          </div>
        </div>
      </header>

      <div className="grid lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 space-y-4">
          <StockChart symbol={sym} initialCandles={daily} initialInterval="1d" />

          <div className="rounded-lg bg-[var(--background-card)] border border-[var(--border)] p-4">
            <h3 className="text-sm font-semibold mb-3">Indicators</h3>
            <IndicatorBadges ind={indicators} />
          </div>

          <div className="rounded-lg bg-[var(--background-card)] border border-[var(--border)] p-4">
            <div className="flex items-baseline justify-between mb-3">
              <h3 className="text-sm font-semibold">Recent News</h3>
              <span className="text-xs text-[var(--accent-bright)]">{sentiment.summary}</span>
            </div>
            <NewsFeed items={news} />
          </div>
        </div>

        <aside className="space-y-4">
          {earnings && <EarningsBadge earnings={earnings} />}

          <div className="rounded-lg bg-[var(--background-card)] border border-[var(--border)] p-4 text-sm">
            <h3 className="text-sm font-semibold mb-2">Snapshot</h3>
            <div className="grid grid-cols-2 gap-y-1.5">
              <div className="text-[var(--foreground-muted)]">Day range</div>
              <div className="text-right font-mono">
                {fmtPrice(quote.dayLow)} – {fmtPrice(quote.dayHigh)}
              </div>
              <div className="text-[var(--foreground-muted)]">52w range</div>
              <div className="text-right font-mono">
                {fmtPrice(quote.fiftyTwoWeekLow)} – {fmtPrice(quote.fiftyTwoWeekHigh)}
              </div>
              <div className="text-[var(--foreground-muted)]">Volume</div>
              <div className="text-right font-mono">{fmtVolume(quote.volume)}</div>
              <div className="text-[var(--foreground-muted)]">Avg 10d</div>
              <div className="text-right font-mono">{fmtVolume(quote.avgVolume10d)}</div>
              <div className="text-[var(--foreground-muted)]">Market cap</div>
              <div className="text-right font-mono">{fmtMarketCap(quote.marketCap)}</div>
            </div>
          </div>

          <PositionSizerForm />

          <TradePlanCard symbol={sym} plan={swingPlan} reasons={swingEval?.pass ? swingEval.reasons : undefined} />
          <TradePlanCard symbol={sym} plan={dayPlan} reasons={dayEval?.pass ? dayEval.reasons : undefined} />

          <Link
            href={`/chat?q=${encodeURIComponent(`What's the trade setup on ${quote.symbol}?`)}`}
            className="block text-center rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-bright)] text-black font-medium py-2 text-sm"
          >
            Ask Claude about {quote.symbol}
          </Link>
        </aside>
      </div>
    </div>
  );
}

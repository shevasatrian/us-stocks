import YahooFinance from "yahoo-finance2";
import type { Candle, EarningsInfo, NewsItem, Quote, SearchHit } from "@/lib/types";
import { cached, TTL } from "@/lib/cache";

const yf = new YahooFinance({
  suppressNotices: ["yahooSurvey", "ripHistorical"],
  validation: { logErrors: false, logOptionsErrors: false },
});

type ChartInterval =
  | "1m" | "2m" | "5m" | "15m" | "30m" | "60m" | "90m"
  | "1h" | "1d" | "5d" | "1wk" | "1mo" | "3mo";

type ChartRange =
  | "1d" | "5d" | "1mo" | "3mo" | "6mo" | "1y" | "2y" | "5y" | "10y" | "ytd" | "max";

const RANGE_TO_MS: Record<ChartRange, number> = {
  "1d": 1 * 24 * 60 * 60 * 1000,
  "5d": 5 * 24 * 60 * 60 * 1000,
  "1mo": 30 * 24 * 60 * 60 * 1000,
  "3mo": 90 * 24 * 60 * 60 * 1000,
  "6mo": 180 * 24 * 60 * 60 * 1000,
  "1y": 365 * 24 * 60 * 60 * 1000,
  "2y": 730 * 24 * 60 * 60 * 1000,
  "5y": 1825 * 24 * 60 * 60 * 1000,
  "10y": 3650 * 24 * 60 * 60 * 1000,
  "ytd": (() => {
    const now = new Date();
    const start = new Date(now.getFullYear(), 0, 1);
    return now.getTime() - start.getTime();
  })(),
  "max": 20 * 365 * 24 * 60 * 60 * 1000,
};

export type CandleOpts = { interval?: ChartInterval; range?: ChartRange };

function toIsoTime(v: unknown): string {
  if (v == null) return "";
  if (v instanceof Date) return v.toISOString();
  if (typeof v === "string") {
    const t = Date.parse(v);
    return Number.isFinite(t) ? new Date(t).toISOString() : "";
  }
  const n = Number(v);
  if (!Number.isFinite(n)) return "";
  // Yahoo sometimes returns seconds, sometimes ms. >1e12 means ms already.
  const ms = n > 1e12 ? n : n * 1000;
  return new Date(ms).toISOString();
}

function normalizeQuote(raw: Record<string, unknown>): Quote {
  const num = (k: string) => {
    const v = raw[k];
    return typeof v === "number" && Number.isFinite(v) ? v : null;
  };
  const str = (k: string) => (typeof raw[k] === "string" ? (raw[k] as string) : "");
  return {
    symbol: str("symbol"),
    name: str("longName") || str("shortName") || str("symbol"),
    price: num("regularMarketPrice") ?? 0,
    change: num("regularMarketChange") ?? 0,
    changePct: num("regularMarketChangePercent") ?? 0,
    volume: num("regularMarketVolume") ?? 0,
    avgVolume10d:
      num("averageDailyVolume10Day") ?? num("averageDailyVolume3Month") ?? 0,
    marketCap: num("marketCap"),
    dayHigh: num("regularMarketDayHigh"),
    dayLow: num("regularMarketDayLow"),
    fiftyTwoWeekHigh: num("fiftyTwoWeekHigh"),
    fiftyTwoWeekLow: num("fiftyTwoWeekLow"),
    preMarketPrice: num("preMarketPrice") ?? undefined,
    postMarketPrice: num("postMarketPrice") ?? undefined,
    asOf: new Date().toISOString(),
  };
}

export async function getQuote(symbol: string): Promise<Quote> {
  return cached(`quote:${symbol}`, TTL.quote, async () => {
    const q = (await yf.quote(symbol)) as unknown as Record<string, unknown>;
    return normalizeQuote(q);
  });
}

export async function getQuotes(symbols: string[]): Promise<Quote[]> {
  if (!symbols.length) return [];
  const results = await Promise.allSettled(symbols.map((s) => getQuote(s)));
  return results
    .map((r) => (r.status === "fulfilled" ? r.value : null))
    .filter((q): q is Quote => q !== null && !!q.symbol);
}

export async function getCandles(symbol: string, opts: CandleOpts = {}): Promise<Candle[]> {
  const interval = opts.interval ?? "1d";
  const range = opts.range ?? "6mo";
  const ttl =
    interval === "1d" || interval === "1wk" || interval === "1mo"
      ? TTL.dailyCandles
      : TTL.intradayCandles;
  const key = `candles:${symbol}:${interval}:${range}`;
  return cached(key, ttl, async () => {
    const end = new Date();
    const start = new Date(end.getTime() - RANGE_TO_MS[range]);
    const result = await yf.chart(symbol, {
      period1: start,
      period2: end,
      interval,
    });
    const quotes = result?.quotes ?? [];
    return quotes
      .filter(
        (q) =>
          q.date != null &&
          q.open != null &&
          q.high != null &&
          q.low != null &&
          q.close != null,
      )
      .map<Candle>((q) => ({
        time: new Date(q.date as unknown as string | number | Date).getTime(),
        open: q.open as number,
        high: q.high as number,
        low: q.low as number,
        close: q.close as number,
        volume: (q.volume as number) ?? 0,
      }));
  });
}

export async function getNews(symbol: string, count = 8): Promise<NewsItem[]> {
  return cached(`news:${symbol}:${count}`, TTL.news, async () => {
    try {
      const res = await yf.search(symbol, {
        newsCount: count,
        quotesCount: 0,
        enableFuzzyQuery: false,
      });
      const news = (res?.news ?? []) as unknown as Record<string, unknown>[];
      return news.map<NewsItem>((n) => ({
        title: (n.title as string) ?? "",
        publisher: (n.publisher as string) ?? "",
        link: (n.link as string) ?? "",
        publishedAt: toIsoTime(n.providerPublishTime),
        summary: (n.summary as string) ?? undefined,
      }));
    } catch {
      return [];
    }
  });
}

export async function getEarnings(symbol: string): Promise<EarningsInfo> {
  return cached(`earnings:${symbol}`, TTL.dailyCandles, async () => {
    try {
      const res = await yf.quoteSummary(symbol, {
        modules: ["calendarEvents"],
      });
      const ev = (res as { calendarEvents?: { earnings?: Record<string, unknown> } })
        ?.calendarEvents?.earnings;
      if (!ev) {
        return { nextDate: null, isEstimate: false, estEPS: null, estRevenue: null };
      }
      const dates = Array.isArray(ev.earningsDate) ? (ev.earningsDate as Date[]) : [];
      const next = dates.find((d) => d instanceof Date && d.getTime() > Date.now()) ?? dates[0] ?? null;
      return {
        nextDate: next ? new Date(next).toISOString() : null,
        isEstimate: Boolean(ev.isEarningsDateEstimate),
        estEPS: typeof ev.earningsAverage === "number" ? (ev.earningsAverage as number) : null,
        estRevenue:
          typeof ev.revenueAverage === "number" ? (ev.revenueAverage as number) : null,
      };
    } catch {
      return { nextDate: null, isEstimate: false, estEPS: null, estRevenue: null };
    }
  });
}

export async function searchSymbols(q: string, limit = 8): Promise<SearchHit[]> {
  if (!q || q.length < 1) return [];
  return cached(`search:${q.toLowerCase()}:${limit}`, TTL.search, async () => {
    try {
      const res = await yf.search(q, {
        quotesCount: limit,
        newsCount: 0,
        enableFuzzyQuery: true,
      });
      const quotes = (res?.quotes ?? []) as unknown as Record<string, unknown>[];
      return quotes
        .filter(
          (qt) =>
            (qt.quoteType === "EQUITY" || qt.quoteType === "ETF") && !!qt.symbol,
        )
        .slice(0, limit)
        .map<SearchHit>((qt) => ({
          symbol: qt.symbol as string,
          name:
            (qt.longname as string) ??
            (qt.shortname as string) ??
            (qt.symbol as string),
          exchange: qt.exchange as string | undefined,
          type: qt.quoteType as string | undefined,
        }));
    } catch {
      return [];
    }
  });
}

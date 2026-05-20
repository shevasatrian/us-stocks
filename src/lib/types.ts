export type Quote = {
  symbol: string;
  name: string;
  price: number;
  change: number;
  changePct: number;
  volume: number;
  avgVolume10d: number;
  marketCap: number | null;
  dayHigh: number | null;
  dayLow: number | null;
  fiftyTwoWeekHigh: number | null;
  fiftyTwoWeekLow: number | null;
  preMarketPrice?: number;
  postMarketPrice?: number;
  asOf: string;
};

export type Candle = {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
};

export type NewsItem = {
  title: string;
  publisher: string;
  link: string;
  publishedAt: string;
  summary?: string;
};

export type SearchHit = {
  symbol: string;
  name: string;
  exchange?: string;
  type?: string;
};

export type MacdState = {
  macd: number;
  signal: number;
  histogram: number;
  bullishCrossBarsAgo: number | null;
};

export type BollingerState = {
  upper: number;
  middle: number;
  lower: number;
  pctB: number;
};

export type Indicators = {
  sma20: number;
  sma50: number;
  sma200: number;
  ema9: number;
  ema20: number;
  rsi14: number;
  atr14: number;
  adx14: number;
  vwap?: number;
  macd: MacdState;
  bb: BollingerState;
  volumeRatio: number;
};

export type TradeStyle = "day" | "swing";

export type TradePlan = {
  style: TradeStyle;
  entry: { type: "market_open" | "pullback" | "breakout"; price: number; note: string };
  stop: { price: number; basis: "swing_low" | "atr" | "vwap"; rMultiple: number };
  targets: { t1: number; t2: number; t3: number; basis: "rr" | "resistance" };
  expectedDurationDays: number;
  expectedDurationLabel: string;
};

export type BullishPick = {
  symbol: string;
  name: string;
  quote: Quote;
  score: number;
  reasons: string[];
  indicators: Indicators;
  plan: TradePlan;
};

export type SentimentSummary = {
  score: number;
  bullishHeadlines: number;
  bearishHeadlines: number;
  summary: string;
};

export type AnalysisReport = BullishPick & {
  sentiment: SentimentSummary;
  news: NewsItem[];
  aiNarrative?: string;
};

export type ChatMsg = {
  role: "user" | "assistant";
  content: string;
};

export type EarningsInfo = {
  nextDate: string | null;       // ISO date string, or null if unknown
  isEstimate: boolean;
  estEPS: number | null;         // estimated EPS, if Yahoo provides it
  estRevenue: number | null;     // estimated revenue, if Yahoo provides it
};

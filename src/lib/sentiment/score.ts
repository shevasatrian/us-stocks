import type { NewsItem, SentimentSummary } from "@/lib/types";

const POS_WORDS = [
  "beat", "beats", "surge", "soar", "rally", "jump", "gain", "upgrade", "buy",
  "outperform", "record", "strong", "growth", "expand", "breakthrough", "approved",
  "launch", "partnership", "deal", "wins", "boost", "raise", "raised", "bullish",
  "positive", "exceed", "exceeded", "high", "rise", "rises", "advance",
];
const NEG_WORDS = [
  "miss", "misses", "plunge", "drop", "fall", "decline", "downgrade", "sell",
  "underperform", "weak", "loss", "losses", "cut", "delay", "lawsuit", "investigation",
  "recall", "warning", "concern", "bearish", "negative", "halt", "probe", "fraud",
  "slump", "tumble", "slip", "slide",
];

export function scoreNews(items: NewsItem[]): SentimentSummary {
  let pos = 0;
  let neg = 0;
  for (const item of items) {
    const text = `${item.title} ${item.summary ?? ""}`.toLowerCase();
    let p = 0, n = 0;
    for (const w of POS_WORDS) if (text.includes(w)) p++;
    for (const w of NEG_WORDS) if (text.includes(w)) n++;
    if (p > n) pos++;
    else if (n > p) neg++;
  }
  const total = items.length || 1;
  const score = (pos - neg) / total;
  let summary: string;
  if (score >= 0.4) summary = "Bullish news flow";
  else if (score >= 0.15) summary = "Mildly positive sentiment";
  else if (score <= -0.4) summary = "Bearish news flow";
  else if (score <= -0.15) summary = "Mildly negative sentiment";
  else summary = "Neutral / mixed coverage";
  return { score, bullishHeadlines: pos, bearishHeadlines: neg, summary };
}

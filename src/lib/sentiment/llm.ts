import type { NewsItem, SentimentSummary } from "@/lib/types";
import { scoreNews as scoreNewsKeyword } from "./score";
import { cached, TTL } from "@/lib/cache";

type LlmSentiment = {
  score: number;      // -1..1
  bullish: number;
  bearish: number;
  summary: string;    // <= 12 words
};

const PROMPT = (headlines: string[]) =>
  `Score sentiment of these stock-news headlines on a -1 (very bearish) to +1 (very bullish) scale.

Headlines:
${headlines.map((h, i) => `${i + 1}. ${h}`).join("\n")}

Respond with JSON only:
{
  "score": number between -1 and 1,
  "bullish": count of bullish headlines (integer),
  "bearish": count of bearish headlines (integer),
  "summary": "short phrase, max 12 words"
}`;

async function tryAnthropic(headlines: string[]): Promise<LlmSentiment | null> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey || apiKey.startsWith("sk-ant-replace")) return null;
  const { default: Anthropic } = await import("@anthropic-ai/sdk");
  const client = new Anthropic({ apiKey });
  const model = process.env.ANTHROPIC_MODEL_FAST || "claude-haiku-4-5";
  const res = await client.messages.create({
    model,
    max_tokens: 256,
    messages: [{ role: "user", content: PROMPT(headlines) }],
  });
  const text = res.content
    .filter((b) => b.type === "text")
    .map((b) => (b as { text: string }).text)
    .join("");
  return parseJsonFromText(text);
}

async function tryOpenAI(headlines: string[]): Promise<LlmSentiment | null> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;
  const { default: OpenAI } = await import("openai");
  const client = new OpenAI({
    apiKey,
    baseURL: process.env.OPENAI_BASE_URL || undefined,
  });
  const model = process.env.OPENAI_MODEL_FAST || "gpt-4o-mini";
  const res = await client.chat.completions.create({
    model,
    max_completion_tokens: 256,
    messages: [{ role: "user", content: PROMPT(headlines) }],
    response_format: { type: "json_object" },
  });
  const text = res.choices?.[0]?.message?.content ?? "";
  return parseJsonFromText(text);
}

async function tryGemini(headlines: string[]): Promise<LlmSentiment | null> {
  const apiKey = process.env.GOOGLE_API_KEY;
  if (!apiKey) return null;
  const { GoogleGenAI } = await import("@google/genai");
  const client = new GoogleGenAI({ apiKey });
  const model = process.env.GOOGLE_MODEL_FAST || "gemini-2.5-flash";
  const res = await client.models.generateContent({
    model,
    contents: [{ role: "user", parts: [{ text: PROMPT(headlines) }] }],
    config: { responseMimeType: "application/json" },
  });
  const text = res.text ?? "";
  return parseJsonFromText(text);
}

function parseJsonFromText(text: string): LlmSentiment | null {
  if (!text) return null;
  // Strip code fences if present
  const cleaned = text
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();
  try {
    const parsed = JSON.parse(cleaned) as Partial<LlmSentiment>;
    if (typeof parsed.score !== "number") return null;
    return {
      score: Math.max(-1, Math.min(1, parsed.score)),
      bullish: typeof parsed.bullish === "number" ? parsed.bullish : 0,
      bearish: typeof parsed.bearish === "number" ? parsed.bearish : 0,
      summary: typeof parsed.summary === "string" ? parsed.summary : "Neutral / mixed coverage",
    };
  } catch {
    return null;
  }
}

async function callBestProvider(headlines: string[]): Promise<LlmSentiment | null> {
  const choice = process.env.AI_PROVIDER?.toLowerCase();
  type Fn = (h: string[]) => Promise<LlmSentiment | null>;
  const order: Fn[] =
    choice === "openai" ? [tryOpenAI, tryAnthropic, tryGemini]
      : choice === "gemini" ? [tryGemini, tryAnthropic, tryOpenAI]
      : [tryAnthropic, tryOpenAI, tryGemini];
  for (const fn of order) {
    try {
      const result = await fn(headlines);
      if (result) return result;
    } catch {
      // Try next provider on failure
    }
  }
  return null;
}

export async function scoreNewsSmart(
  symbol: string,
  items: NewsItem[],
): Promise<SentimentSummary> {
  if (!items.length) {
    return { score: 0, bullishHeadlines: 0, bearishHeadlines: 0, summary: "No recent news" };
  }
  return cached(`sentiment:${symbol}`, TTL.news, async () => {
    const headlines = items.slice(0, 10).map((n) => n.title).filter(Boolean);
    if (!headlines.length) return scoreNewsKeyword(items);
    const llm = await callBestProvider(headlines);
    if (llm) {
      return {
        score: llm.score,
        bullishHeadlines: llm.bullish,
        bearishHeadlines: llm.bearish,
        summary: llm.summary,
      };
    }
    return scoreNewsKeyword(items);
  });
}

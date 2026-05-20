import type Anthropic from "@anthropic-ai/sdk";

export const recommendStockTool: Anthropic.Tool = {
  name: "recommend_stock",
  description:
    "Emit one bullish stock recommendation. Call this 1-3 times to give the user multiple picks. Only use symbols that appear in SCREENER_CONTEXT.",
  input_schema: {
    type: "object",
    required: [
      "symbol",
      "style",
      "entry",
      "stop",
      "targets",
      "expectedDurationDays",
      "thesis",
      "confidence",
    ],
    properties: {
      symbol: { type: "string", description: "Ticker symbol, e.g. NVDA" },
      style: {
        type: "string",
        enum: ["day", "swing"],
        description: "Trading style this pick is for",
      },
      entry: { type: "number", description: "Suggested entry price" },
      stop: { type: "number", description: "Stop-loss price (below entry)" },
      targets: {
        type: "array",
        items: { type: "number" },
        minItems: 1,
        maxItems: 3,
        description: "Profit-taking levels, ascending",
      },
      expectedDurationDays: {
        type: "integer",
        description: "Expected bullish duration in trading days. 0 = intraday.",
      },
      thesis: {
        type: "string",
        description:
          "One paragraph covering trend, momentum, volume, news catalyst, and risk.",
      },
      confidence: { type: "string", enum: ["low", "medium", "high"] },
    },
  },
};

export type RecommendStockInput = {
  symbol: string;
  style: "day" | "swing";
  entry: number;
  stop: number;
  targets: number[];
  expectedDurationDays: number;
  thesis: string;
  confidence: "low" | "medium" | "high";
};

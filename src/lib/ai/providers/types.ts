import type { BullishPick, ChatMsg, NewsItem } from "@/lib/types";

export type StreamArgs = {
  history: ChatMsg[];
  userMessage: string;
  picks: BullishPick[];
  news: Record<string, NewsItem[]>;
};

export type ProviderName = "anthropic" | "openai" | "gemini";

export interface ChatProvider {
  name: ProviderName;
  stream(args: StreamArgs): Promise<Response>;
}

export type SseEmit = (
  event:
    | "meta"
    | "picks"
    | "text_start"
    | "text"
    | "tool_start"
    | "tool_json"
    | "block_stop"
    | "done"
    | "error",
  data: unknown,
) => void;

export type PickSummary = {
  symbol: string;
  style: "day" | "swing";
  score: number;
  reasons: string[];
};

export function summarizePicks(picks: import("@/lib/types").BullishPick[]): PickSummary[] {
  return picks.map((p) => ({
    symbol: p.symbol,
    style: p.plan.style,
    score: p.score,
    reasons: p.reasons,
  }));
}

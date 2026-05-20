import type { TradeStyle } from "@/lib/types";

const DAY_RX = /\b(day\s*trade|daytrade|intraday|scalp|today|tomorrow morning|premarket|pre-market|open)\b/i;
const SWING_RX = /\b(swing|hold|week|weeks|month|months|few days|days?)\b/i;

export type IntentResult = {
  style: TradeStyle;
  source: "explicit" | "default";
};

export function parseIntent(text: string): IntentResult {
  const t = text || "";
  const isDay = DAY_RX.test(t);
  const isSwing = SWING_RX.test(t);
  if (isDay && !isSwing) return { style: "day", source: "explicit" };
  if (isSwing && !isDay) return { style: "swing", source: "explicit" };
  if (isDay && isSwing) {
    // both — favor swing (more specific time horizons usually beat 'today' references)
    return { style: "swing", source: "explicit" };
  }
  // Default: swing if market closed, day if market open and pre-noon ET
  const now = new Date();
  // Approx ET hour (no DST handling)
  const etHour = (now.getUTCHours() - 5 + 24) % 24;
  const minute = now.getUTCMinutes();
  const day = now.getUTCDay();
  const isWeekday = day >= 1 && day <= 5;
  const marketOpen =
    isWeekday && ((etHour === 9 && minute >= 30) || (etHour >= 10 && etHour < 16));
  if (marketOpen && etHour < 12) return { style: "day", source: "default" };
  return { style: "swing", source: "default" };
}

import type { ChatProvider, ProviderName } from "./types";
import { anthropicProvider } from "./anthropic";
import { openaiProvider } from "./openai";
import { geminiProvider } from "./gemini";

function validKey(k?: string): boolean {
  if (!k) return false;
  if (k.startsWith("sk-ant-replace-me")) return false;
  if (k.startsWith("sk-replace")) return false;
  if (k === "replace-me") return false;
  return k.length > 10;
}

export function getProvider(): ChatProvider {
  const choice = process.env.AI_PROVIDER?.toLowerCase() as ProviderName | undefined;
  if (choice === "anthropic") return anthropicProvider();
  if (choice === "openai") return openaiProvider();
  if (choice === "gemini") return geminiProvider();

  // Auto-detect by available key (priority: anthropic > openai > gemini).
  if (validKey(process.env.ANTHROPIC_API_KEY)) return anthropicProvider();
  if (validKey(process.env.OPENAI_API_KEY)) return openaiProvider();
  if (validKey(process.env.GOOGLE_API_KEY)) return geminiProvider();

  throw new Error(
    "No AI provider configured. Set ANTHROPIC_API_KEY, OPENAI_API_KEY, or GOOGLE_API_KEY in .env.local, " +
      "and optionally AI_PROVIDER=anthropic|openai|gemini.",
  );
}

export type { ChatProvider, ProviderName, StreamArgs } from "./types";

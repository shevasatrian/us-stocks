import Anthropic from "@anthropic-ai/sdk";

let _client: Anthropic | null = null;

export function anthropic(): Anthropic {
  if (_client) return _client;
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key || key === "sk-ant-replace-me") {
    throw new Error("ANTHROPIC_API_KEY missing or unset in .env.local");
  }
  _client = new Anthropic({ apiKey: key });
  return _client;
}

export function modelName(): string {
  return process.env.ANTHROPIC_MODEL || "claude-opus-4-7";
}

export function modelFast(): string {
  return process.env.ANTHROPIC_MODEL_FAST || "claude-haiku-4-5";
}

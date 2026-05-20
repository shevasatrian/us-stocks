# US Stocks Local

Local-only Next.js dashboard for U.S. stocks: live quotes via Yahoo Finance, technical + sentiment screening, day-trading vs swing-trading bullish picks, and an AI-powered chat that emits structured trade recommendations.

## Setup

```powershell
npm install
cp .env.example .env.local
# edit .env.local — set at least one provider key (see "AI providers" below)
npm run dev
```

Open http://localhost:3000.

## Scripts

- `npm run dev` — start dev server on :3000
- `npm run build && npm start` — production build
- `npm run typecheck` — TS check without emit
- `npm run lint`

## AI providers

The chat bot supports three providers, selected via `AI_PROVIDER` in `.env.local` (or auto-detected from whichever key is set). Restart `npm run dev` after changing the env.

### Anthropic Claude (default)

```
AI_PROVIDER=anthropic
ANTHROPIC_API_KEY=sk-ant-...
ANTHROPIC_MODEL=claude-sonnet-4-6      # or claude-opus-4-7
```

### OpenAI

```
AI_PROVIDER=openai
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4o                     # or gpt-5, gpt-4.1-mini
```

### OpenRouter (one key → many models: GPT, Claude, Gemini, Llama, Mistral, …)

```
AI_PROVIDER=openai
OPENAI_API_KEY=sk-or-...
OPENAI_BASE_URL=https://openrouter.ai/api/v1
OPENAI_MODEL=anthropic/claude-sonnet-4   # any model id from openrouter.ai/models
```

### Ollama (local, free, no API key)

Run a tool-call-capable model first:
```powershell
ollama pull qwen2.5:7b
ollama serve   # if not already running
```

Then:
```
AI_PROVIDER=openai
OPENAI_API_KEY=ollama
OPENAI_BASE_URL=http://localhost:11434/v1
OPENAI_MODEL=qwen2.5:7b                  # or llama3.1:8b, mistral-small, etc.
```
Note: reasoning quality on small local models is lower than frontier APIs; pick Qwen 2.5+ or Llama 3.1+ for working tool calls.

### Google Gemini

```
AI_PROVIDER=gemini
GOOGLE_API_KEY=...
GOOGLE_MODEL=gemini-2.5-flash            # or gemini-2.5-pro
```

## What runs where

- All market data is fetched server-side through `src/lib/yahoo/client.ts` (wraps `yahoo-finance2`).
- Screener algorithms in `src/lib/screener/{swing,day,bullish}.ts`.
- Trade-plan math (entry/stop/targets/duration) in `src/lib/trade/plan.ts` — pure math, no LLM.
- AI providers in `src/lib/ai/providers/` — three adapters behind a common `ChatProvider` interface. All emit the same SSE event vocabulary so the UI is provider-agnostic. The bot only recommends symbols already surfaced by the screener.

## Disclaimer

For personal informational use only. Not investment advice. Quotes may be delayed up to ~15 minutes.

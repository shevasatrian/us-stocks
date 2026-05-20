# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

The Next.js warning above is load-bearing: this repo uses Next.js 16.2.6 (App Router, Turbopack-by-default). Check `node_modules/next/dist/docs/` before assuming patterns from older Next.js versions.

## Commands

- `npm run dev` — dev server on http://localhost:3000
- `npm run build` — production build (uses Turbopack)
- `npm run start` — serve the production build on :3000
- `npm run typecheck` — `tsc --noEmit`
- `npm run lint` — ESLint via `eslint-config-next`

No test framework is wired up; if you add tests, propose the framework choice first.

## Architecture

### Data layer
All market data flows through one file: `src/lib/yahoo/client.ts`, a wrapper around `yahoo-finance2` v3 (instantiated as a class — the static-method form returns `never` and is deprecated). Every route and Server Component goes through this wrapper, never the SDK directly. Caching is layered at this level via `src/lib/cache.ts` (a single shared `LRUCache` with per-entry TTLs defined in `TTL`). Cache keys follow `kind:symbol:params`. Use `bust(prefix)` to invalidate.

API routes must `export const runtime = "nodejs"` — `yahoo-finance2` uses Node-only APIs (cookie jar, fetch interceptors). Also note `next.config.ts` has `serverExternalPackages: ["yahoo-finance2"]` for the same reason; do not remove it.

### Screeners → trade plans → AI (the core flow)
The "bullish screener" is two algorithms behind one entry point:
- `src/lib/screener/swing.ts` — daily candles, hard filters (trend alignment, RSI, ADX, liquidity) then weighted scoring out of 100
- `src/lib/screener/day.ts` — 5-min intraday + daily context, hard filters around VWAP/gap/RSI/volume then scoring
- `src/lib/screener/bullish.ts` — orchestrator with batched concurrency (`concurrency.ts`)

Trade plans (`src/lib/trade/plan.ts`) are **pure math** — they take screener output and produce `entry/stop/targets/expectedDurationDays`. No LLM is involved in producing the numbers; this is a deliberate grounding choice. The AI layer only narrates and may emit picks via tool calls.

### AI provider abstraction
Three backends behind one interface (`src/lib/ai/providers/types.ts`):
- `anthropic.ts` — `@anthropic-ai/sdk`, includes prompt caching (`cache_control: ephemeral`) on both system prompt and screener context block
- `openai.ts` — `openai` SDK; supports custom `baseURL` so this single adapter also covers OpenRouter, Ollama, DeepSeek, xAI, Groq, Together
- `gemini.ts` — `@google/genai`; uses `parametersJsonSchema` passthrough so the tool schema in `src/lib/ai/tools.ts` is reused without translation

Factory: `getProvider()` in `src/lib/ai/providers/index.ts`. Selects by `AI_PROVIDER=anthropic|openai|gemini` env, else auto-detects by which API key is set.

**Critical contract**: every adapter emits the same SSE event vocabulary so the chat UI is provider-agnostic: `meta`, `picks`, `text_start`, `text`, `tool_start`, `tool_json`, `block_stop`, `done`, `error`. The shared SSE writer is `providers/sse.ts`; the shared prompt+context builder is `providers/context.ts`. When adding a new provider, normalize its native events into this vocabulary.

The chat uses a **retrieve-then-recommend** pattern: `/api/chat/route.ts` runs the screener server-side, passes results as `SCREENER_CONTEXT` to the LLM, and the LLM is instructed to only recommend symbols from that context. The `recommend_stock` tool schema (`src/lib/ai/tools.ts`) is the structured output contract — UI renders `RecommendationCard` from incremental `tool_json` events as they stream in.

### Sentiment
`src/lib/sentiment/llm.ts` is the entry point. It calls whichever provider's fast model is configured (`ANTHROPIC_MODEL_FAST` / `OPENAI_MODEL_FAST` / `GOOGLE_MODEL_FAST`), with `src/lib/sentiment/score.ts` (keyword-based) as the fallback when no key is available. Results are cached per-symbol via the shared LRU at the `TTL.news` (5min) tier.

### Time handling
The U.S. equity market session is anchored in ET, DST-aware. Use `Intl.DateTimeFormat` with `timeZone: "America/New_York"` — see `src/lib/indicators/vwap.ts` (session keys for VWAP anchoring) and `src/lib/market/state.ts` (`getMarketState` → `pre|open|post|closed`). Do not hardcode UTC offsets.

### Universe
`src/lib/universe/tickers.ts` is a hand-maintained constant — ~140 tickers, no dynamic discovery. `DAY_TRADE_FOCUS` is a pre-filtered subset (high-volatility/high-volume) to keep the day-screener scan bounded. `SWING_FOCUS` is the full universe. S&P 500 membership rots — if a recommendation references "scan the whole market," remember this list is the actual scope.

### Rate limiting
`src/lib/ratelimit.ts` is a simple in-memory window counter. Single-process only; appropriate for a local app. Currently the `/api/chat` route is the only consumer (30 req/min global). The cache and rate-limit state are both in-process — restarting `npm run dev` clears them.

### Chat client state
`src/app/chat/page.tsx` persists message history to `localStorage` (key `us-stocks.chat.v1`, last 40 messages). The `streaming` flag is never persisted. Assistant text is rendered through `react-markdown` with a tight component allow-list (links open in a new tab; no raw HTML).

## Env vars

See `.env.example`. At least one of `ANTHROPIC_API_KEY` / `OPENAI_API_KEY` / `GOOGLE_API_KEY` must be set for `/api/chat` to work. `AI_PROVIDER` overrides auto-detection. For OpenRouter / Ollama / DeepSeek / xAI / Groq / Together, use `AI_PROVIDER=openai` with `OPENAI_BASE_URL` pointed at the provider's OpenAI-compatible endpoint — see README "AI providers" section for concrete recipes.

## Disclaimer

For personal informational use only. Not investment advice.

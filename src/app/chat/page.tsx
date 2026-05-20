"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { MarkdownRenderer } from "@/components/MarkdownRenderer";
import { RecommendationCard } from "@/components/RecommendationCard";
import type { RecommendStockInput } from "@/lib/ai/tools";

type Block =
  | { kind: "text"; text: string }
  | { kind: "tool"; partialJson: string; parsed?: Partial<RecommendStockInput> };

type Meta = { provider: string; model: string };
type PickItem = { symbol: string; style: "day" | "swing"; score: number; reasons: string[] };

type Message = {
  role: "user" | "assistant";
  blocks: Block[];
  streaming?: boolean;
  meta?: Meta;
  picks?: Record<string, PickItem>;
};

const SUGGESTIONS = [
  "Give me a swing pick for the next 2 weeks",
  "What's a day trade for tomorrow morning?",
  "Best bullish setup right now and why",
  "Show me a tech name with strong momentum",
];

const STORAGE_KEY = "us-stocks.chat.v1";
const STORAGE_LIMIT = 40;   // max messages persisted

function tryParse(json: string): Partial<RecommendStockInput> | undefined {
  if (!json) return undefined;
  try {
    return JSON.parse(json);
  } catch {
    const repaired = json.replace(/,\s*$/, "").replace(/:\s*$/, ": null");
    for (const closing of ["}", "]}", "}}"]) {
      try {
        return JSON.parse(repaired + closing) as Partial<RecommendStockInput>;
      } catch { /* keep trying */ }
    }
    return undefined;
  }
}

function loadPersisted(): Message[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Message[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function savePersisted(messages: Message[]) {
  if (typeof window === "undefined") return;
  try {
    const trimmed = messages.slice(-STORAGE_LIMIT).map((m) => ({
      ...m,
      streaming: false,           // never persist streaming flag
    }));
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
  } catch { /* quota / private mode */ }
}

function ChatInner() {
  const search = useSearchParams();
  const initialQuery = search.get("q") ?? "";
  const [input, setInput] = useState(initialQuery);
  const [messages, setMessages] = useState<Message[]>([]);
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const sentInitialRef = useRef(false);
  const hydratedRef = useRef(false);

  // Hydrate from localStorage on mount.
  useEffect(() => {
    if (hydratedRef.current) return;
    hydratedRef.current = true;
    const persisted = loadPersisted();
    if (persisted.length) setMessages(persisted);
  }, []);

  // Persist on every meaningful change.
  useEffect(() => {
    if (!hydratedRef.current) return;
    savePersisted(messages);
  }, [messages]);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages]);

  const submit = async (text: string) => {
    if (!text.trim() || sending) return;
    setSending(true);
    setInput("");
    const userMsg: Message = { role: "user", blocks: [{ kind: "text", text }] };
    const asstMsg: Message = { role: "assistant", blocks: [], streaming: true };
    const fullMessages = [...messages, userMsg, asstMsg];
    setMessages(fullMessages);

    const apiMessages = [...messages, userMsg].map((m) => ({
      role: m.role,
      content: m.blocks
        .filter((b) => b.kind === "text")
        .map((b) => (b as Extract<Block, { kind: "text" }>).text)
        .join("\n"),
    }));

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: apiMessages }),
      });
      if (!res.ok || !res.body) {
        const errBody = await res.text();
        appendText(`Error: ${errBody}`);
        finishStream();
        return;
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buf = "";
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        const events = buf.split("\n\n");
        buf = events.pop() ?? "";
        for (const evt of events) {
          const lines = evt.split("\n");
          let eventName = "message";
          let dataStr = "";
          for (const line of lines) {
            if (line.startsWith("event:")) eventName = line.slice(6).trim();
            else if (line.startsWith("data:")) dataStr += line.slice(5).trim();
          }
          if (!dataStr) continue;
          let data: Record<string, unknown>;
          try { data = JSON.parse(dataStr); } catch { continue; }
          handleEvent(eventName, data);
        }
      }
    } catch (e) {
      appendText(`Connection error: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      finishStream();
      setSending(false);
    }
  };

  const handleEvent = (eventName: string, data: Record<string, unknown>) => {
    setMessages((prev) => {
      const copy = prev.slice();
      const last = copy[copy.length - 1];
      if (!last || last.role !== "assistant") return prev;
      const blocks = last.blocks.slice();
      const idx = (data.index as number) ?? 0;

      if (eventName === "meta") {
        copy[copy.length - 1] = {
          ...last,
          meta: { provider: String(data.provider ?? ""), model: String(data.model ?? "") },
        };
        return copy;
      }
      if (eventName === "picks") {
        const items = (data.items as PickItem[]) ?? [];
        const picksMap: Record<string, PickItem> = {};
        for (const it of items) picksMap[it.symbol] = it;
        copy[copy.length - 1] = { ...last, picks: picksMap };
        return copy;
      }
      if (eventName === "text_start") {
        blocks[idx] = { kind: "text", text: "" };
      } else if (eventName === "text") {
        const b = blocks[idx];
        const text = String(data.text ?? "");
        if (b?.kind === "text") blocks[idx] = { kind: "text", text: b.text + text };
        else blocks[idx] = { kind: "text", text };
      } else if (eventName === "tool_start") {
        blocks[idx] = { kind: "tool", partialJson: "" };
      } else if (eventName === "tool_json") {
        const b = blocks[idx];
        const next = (b?.kind === "tool" ? b.partialJson : "") + String(data.partial ?? "");
        blocks[idx] = { kind: "tool", partialJson: next, parsed: tryParse(next) };
      } else if (eventName === "error") {
        const text = `Error: ${(data.message as string) ?? "unknown"}`;
        blocks.push({ kind: "text", text });
      }

      copy[copy.length - 1] = { ...last, blocks };
      return copy;
    });
  };

  const appendText = (text: string) => {
    setMessages((prev) => {
      const copy = prev.slice();
      const last = copy[copy.length - 1];
      if (!last || last.role !== "assistant") return prev;
      copy[copy.length - 1] = { ...last, blocks: [...last.blocks, { kind: "text", text }] };
      return copy;
    });
  };

  const finishStream = () => {
    setMessages((prev) => {
      const copy = prev.slice();
      const last = copy[copy.length - 1];
      if (!last || last.role !== "assistant") return prev;
      copy[copy.length - 1] = { ...last, streaming: false };
      return copy;
    });
  };

  const clearChat = () => {
    setMessages([]);
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(STORAGE_KEY);
    }
  };

  // Auto-send initial query from URL once
  useEffect(() => {
    if (initialQuery && !sentInitialRef.current && hydratedRef.current) {
      sentInitialRef.current = true;
      submit(initialQuery);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialQuery, messages.length === 0]);

  return (
    <div className="flex flex-col h-[calc(100vh-180px)]">
      {messages.length > 0 && (
        <div className="mb-2 flex justify-end">
          <button
            onClick={clearChat}
            className="text-xs text-[var(--foreground-muted)] hover:text-[var(--foreground)]"
          >
            Clear conversation
          </button>
        </div>
      )}
      <div ref={scrollRef} className="flex-1 overflow-y-auto pr-2 space-y-4">
        {messages.length === 0 ? (
          <div className="rounded-lg bg-[var(--background-card)] border border-[var(--border)] p-6">
            <h2 className="text-base font-semibold mb-1">Ask the analyst</h2>
            <p className="text-sm text-[var(--foreground-muted)] mb-4">
              Ground-truth picks come from the live screener — the AI won&apos;t invent tickers.
              Mention &quot;day&quot; or &quot;swing&quot; to pick a style.
            </p>
            <div className="flex flex-wrap gap-2">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => submit(s)}
                  className="text-xs px-3 py-1.5 rounded-full bg-[var(--background-elevated)] border border-[var(--border)] hover:border-[var(--accent)]"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((m, i) => (
            <div key={i} className={m.role === "user" ? "flex justify-end" : ""}>
              <div
                className={
                  m.role === "user"
                    ? "max-w-[80%] rounded-lg bg-[var(--accent)] text-black px-4 py-2 text-sm"
                    : "max-w-full w-full"
                }
              >
                {m.blocks.map((b, j) => {
                  if (b.kind === "text") {
                    if (m.role === "user") {
                      return <p key={j}>{b.text}</p>;
                    }
                    return (
                      <div
                        key={j}
                        className="text-sm leading-relaxed text-[var(--foreground)] my-2"
                      >
                        <MarkdownRenderer>{b.text}</MarkdownRenderer>
                      </div>
                    );
                  }
                  const sym = b.parsed?.symbol;
                  const screenerReasons = sym && m.picks ? m.picks[sym]?.reasons : undefined;
                  return (
                    <RecommendationCard
                      key={j}
                      rec={b.parsed ?? {}}
                      partial={m.streaming}
                      screenerReasons={screenerReasons}
                    />
                  );
                })}
                {m.role === "assistant" && m.meta && (
                  <div className="mt-1 text-[10px] text-[var(--foreground-muted)] font-mono">
                    {m.meta.provider} · {m.meta.model}
                  </div>
                )}
                {m.streaming && m.blocks.length === 0 && (
                  <div className="text-xs text-[var(--foreground-muted)] animate-pulse">
                    Running screener and thinking…
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit(input);
        }}
        className="mt-3 flex gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask for a day trade or swing pick…"
          disabled={sending}
          className="flex-1 h-11 rounded-md bg-[var(--background-elevated)] border border-[var(--border)] px-4 text-sm focus:outline-none focus:border-[var(--accent)]"
        />
        <button
          type="submit"
          disabled={sending || !input.trim()}
          className="h-11 px-5 rounded-md bg-[var(--accent)] hover:bg-[var(--accent-bright)] text-black font-medium text-sm disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {sending ? "…" : "Send"}
        </button>
      </form>
    </div>
  );
}

export default function ChatPage() {
  return (
    <Suspense fallback={<div className="text-sm text-[var(--foreground-muted)]">Loading…</div>}>
      <ChatInner />
    </Suspense>
  );
}

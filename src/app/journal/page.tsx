"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  closeJournalEntry,
  removeJournalEntry,
  useJournal,
  type JournalEntry,
} from "@/lib/store/journal";
import type { Quote } from "@/lib/types";
import { fmtPrice, fmtPct } from "@/lib/formatters";

export default function JournalPage() {
  const entries = useJournal();
  const [quotes, setQuotes] = useState<Record<string, Quote>>({});

  const openSymbols = useMemo(
    () => Array.from(new Set(entries.filter((e) => !e.closedAt).map((e) => e.symbol))),
    [entries],
  );

  useEffect(() => {
    if (openSymbols.length === 0) {
      setQuotes({});
      return;
    }
    let cancel = false;
    async function load() {
      try {
        const url = `/api/quotes?symbols=${encodeURIComponent(openSymbols.join(","))}`;
        const res = await fetch(url);
        if (!res.ok) return;
        const data: Quote[] = await res.json();
        if (cancel) return;
        const map: Record<string, Quote> = {};
        for (const q of data) map[q.symbol] = q;
        setQuotes(map);
      } catch { /* ignore */ }
    }
    load();
    const id = setInterval(load, 30_000);
    return () => { cancel = true; clearInterval(id); };
  }, [openSymbols]);

  const open = entries.filter((e) => !e.closedAt);
  const closed = entries.filter((e) => e.closedAt);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-xl font-semibold mb-1">Trade Journal</h1>
        <p className="text-sm text-[var(--foreground-muted)]">
          Local-only — stored in your browser. {entries.length} {entries.length === 1 ? "entry" : "entries"}.
        </p>
      </header>

      <Section title={`Open positions (${open.length})`}>
        {open.length === 0 ? (
          <EmptyState text="No open positions yet. Add one from any Trade Plan card or AI recommendation." />
        ) : (
          <EntriesTable entries={open} quotes={quotes} live />
        )}
      </Section>

      <Section title={`Closed (${closed.length})`}>
        {closed.length === 0 ? (
          <EmptyState text="No closed trades yet." />
        ) : (
          <EntriesTable entries={closed} quotes={quotes} />
        )}
      </Section>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="text-sm font-semibold mb-2">{title}</h2>
      {children}
    </section>
  );
}

function EmptyState({ text }: { text: string }) {
  return (
    <div className="rounded-lg bg-[var(--background-card)] border border-[var(--border)] p-6 text-sm text-[var(--foreground-muted)]">
      {text}
    </div>
  );
}

function EntriesTable({
  entries,
  quotes,
  live,
}: {
  entries: JournalEntry[];
  quotes: Record<string, Quote>;
  live?: boolean;
}) {
  return (
    <div className="rounded-lg bg-[var(--background-card)] border border-[var(--border)] overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="text-xs text-[var(--foreground-muted)] uppercase">
          <tr>
            <th className="text-left px-4 py-2">Symbol</th>
            <th className="text-right px-4 py-2">Style</th>
            <th className="text-right px-4 py-2">Entry</th>
            <th className="text-right px-4 py-2">Stop</th>
            <th className="text-right px-4 py-2">Target</th>
            <th className="text-right px-4 py-2">Shares</th>
            <th className="text-right px-4 py-2">{live ? "Last" : "Exit"}</th>
            <th className="text-right px-4 py-2">P/L</th>
            <th className="text-right px-4 py-2">Opened</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {entries.map((e) => (
            <Row key={e.id} entry={e} quote={quotes[e.symbol]} live={live} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Row({
  entry,
  quote,
  live,
}: {
  entry: JournalEntry;
  quote?: Quote;
  live?: boolean;
}) {
  const last = entry.exitPrice ?? quote?.price ?? null;
  const pl = last != null ? (last - entry.entry) * entry.shares : null;
  const plPct = last != null && entry.entry > 0 ? ((last - entry.entry) / entry.entry) * 100 : null;
  const positive = (pl ?? 0) >= 0;

  return (
    <tr className="border-t border-[var(--border)]">
      <td className="px-4 py-2">
        <Link href={`/stocks/${entry.symbol}`} className="font-mono font-semibold hover:text-[var(--accent-bright)]">
          {entry.symbol}
        </Link>
      </td>
      <td className="px-4 py-2 text-right text-xs uppercase tracking-wide text-[var(--foreground-muted)]">{entry.style}</td>
      <td className="px-4 py-2 text-right font-mono">{fmtPrice(entry.entry)}</td>
      <td className="px-4 py-2 text-right font-mono text-[var(--bear)]">{fmtPrice(entry.stop)}</td>
      <td className="px-4 py-2 text-right font-mono text-[var(--bull)]">{fmtPrice(entry.target)}</td>
      <td className="px-4 py-2 text-right font-mono">{entry.shares}</td>
      <td className="px-4 py-2 text-right font-mono">{last != null ? fmtPrice(last) : "—"}</td>
      <td className={"px-4 py-2 text-right font-mono " + (positive ? "text-[var(--bull)]" : "text-[var(--bear)]")}>
        {pl != null ? `${fmtPrice(pl)} (${fmtPct(plPct ?? 0)})` : "—"}
      </td>
      <td className="px-4 py-2 text-right text-xs text-[var(--foreground-muted)]">
        {new Date(entry.openedAt).toLocaleDateString()}
      </td>
      <td className="px-4 py-2 text-right">
        {live && quote ? (
          <button
            onClick={() => closeJournalEntry(entry.id, quote.price)}
            className="text-xs text-[var(--accent-bright)] hover:underline mr-2"
          >
            Close
          </button>
        ) : null}
        <button
          onClick={() => {
            if (confirm(`Remove ${entry.symbol} from journal?`)) {
              removeJournalEntry(entry.id);
            }
          }}
          className="text-xs text-[var(--foreground-muted)] hover:text-[var(--bear)]"
        >
          ✕
        </button>
      </td>
    </tr>
  );
}

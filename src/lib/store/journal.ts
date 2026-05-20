"use client";

import { useSyncExternalStore } from "react";

export type JournalEntry = {
  id: string;
  symbol: string;
  side: "long";
  style: "day" | "swing";
  entry: number;
  stop: number;
  target: number;
  shares: number;
  openedAt: string;        // ISO
  closedAt?: string;       // ISO
  exitPrice?: number;
  notes?: string;
};

const KEY = "us-stocks.journal.v1";
const EVT = "us-stocks.journal.changed";
const EMPTY: JournalEntry[] = [];

// useSyncExternalStore requires getSnapshot() return the same reference when
// data hasn't changed — re-parsing on every call would create a fresh array
// and trigger an infinite render loop.
let lastRaw: string | null | undefined = undefined;
let lastParsed: JournalEntry[] = EMPTY;

function read(): JournalEntry[] {
  if (typeof window === "undefined") return EMPTY;
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(KEY);
  } catch {
    return EMPTY;
  }
  if (raw === lastRaw) return lastParsed;
  lastRaw = raw;
  if (!raw) {
    lastParsed = EMPTY;
    return EMPTY;
  }
  try {
    const parsed = JSON.parse(raw) as JournalEntry[];
    lastParsed = Array.isArray(parsed) ? parsed : EMPTY;
  } catch {
    lastParsed = EMPTY;
  }
  return lastParsed;
}

function write(next: JournalEntry[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(EVT));
  } catch { /* quota or private mode */ }
}

function subscribe(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) callback();
  };
  const onLocal = () => callback();
  window.addEventListener("storage", onStorage);
  window.addEventListener(EVT, onLocal);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(EVT, onLocal);
  };
}

function uid(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

export function getJournal(): JournalEntry[] {
  return read();
}

export function addJournalEntry(e: Omit<JournalEntry, "id" | "openedAt">): JournalEntry {
  const entry: JournalEntry = {
    ...e,
    id: uid(),
    openedAt: new Date().toISOString(),
  };
  write([entry, ...read()]);
  return entry;
}

export function updateJournalEntry(id: string, patch: Partial<JournalEntry>) {
  write(read().map((e) => (e.id === id ? { ...e, ...patch } : e)));
}

export function removeJournalEntry(id: string) {
  write(read().filter((e) => e.id !== id));
}

export function closeJournalEntry(id: string, exitPrice: number) {
  updateJournalEntry(id, { closedAt: new Date().toISOString(), exitPrice });
}

export function useJournal(): JournalEntry[] {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

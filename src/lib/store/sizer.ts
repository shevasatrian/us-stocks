"use client";

import { useSyncExternalStore } from "react";

export type SizerSettings = {
  accountSize: number;     // USD
  riskPercent: number;     // 0–10, percent of account per trade
};

const KEY = "us-stocks.sizer.v1";
const DEFAULTS: SizerSettings = { accountSize: 10000, riskPercent: 1 };

const EVT = "us-stocks.sizer.changed";

// useSyncExternalStore requires getSnapshot() return the same reference when
// data hasn't changed. Cache the parsed value so identical raw input always
// returns the same object reference.
let lastRaw: string | null | undefined = undefined;
let lastParsed: SizerSettings = DEFAULTS;

function read(): SizerSettings {
  if (typeof window === "undefined") return DEFAULTS;
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(KEY);
  } catch {
    return DEFAULTS;
  }
  if (raw === lastRaw) return lastParsed;
  lastRaw = raw;
  if (!raw) {
    lastParsed = DEFAULTS;
    return DEFAULTS;
  }
  try {
    const parsed = JSON.parse(raw) as Partial<SizerSettings>;
    lastParsed = {
      accountSize: clampNum(parsed.accountSize, 1, 1e10, DEFAULTS.accountSize),
      riskPercent: clampNum(parsed.riskPercent, 0.05, 25, DEFAULTS.riskPercent),
    };
  } catch {
    lastParsed = DEFAULTS;
  }
  return lastParsed;
}

function clampNum(v: unknown, lo: number, hi: number, fallback: number): number {
  const n = typeof v === "number" ? v : Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(hi, Math.max(lo, n));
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

export function getSizerSettings(): SizerSettings {
  return read();
}

export function setSizerSettings(next: SizerSettings) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(EVT));
  } catch { /* quota or private mode */ }
}

export function useSizerSettings(): SizerSettings {
  return useSyncExternalStore(subscribe, read, () => DEFAULTS);
}

// Pure math, used by both inline cards and the form.
export type SizingResult = {
  shares: number;
  dollarRisk: number;
  capital: number;
  capitalLimited: boolean;
};

export function computeSizing(
  entry: number,
  stop: number,
  settings: SizerSettings,
): SizingResult {
  const riskPerShare = Math.max(0.0001, entry - stop);
  const dollarRisk = settings.accountSize * (settings.riskPercent / 100);
  let shares = Math.max(0, Math.floor(dollarRisk / riskPerShare));
  const capitalIdeal = shares * entry;
  let capitalLimited = false;
  if (capitalIdeal > settings.accountSize) {
    shares = Math.max(0, Math.floor(settings.accountSize / entry));
    capitalLimited = true;
  }
  return {
    shares,
    dollarRisk: shares * riskPerShare,
    capital: shares * entry,
    capitalLimited,
  };
}

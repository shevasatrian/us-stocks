"use client";

import { useState } from "react";
import { addJournalEntry } from "@/lib/store/journal";
import { computeSizing, getSizerSettings } from "@/lib/store/sizer";

export function AddToJournal({
  symbol,
  style,
  entry,
  stop,
  target,
}: {
  symbol: string;
  style: "day" | "swing";
  entry: number;
  stop: number;
  target: number;
}) {
  const [added, setAdded] = useState(false);

  const onAdd = () => {
    const sizer = getSizerSettings();
    const { shares } = computeSizing(entry, stop, sizer);
    addJournalEntry({
      symbol,
      side: "long",
      style,
      entry,
      stop,
      target,
      shares: Math.max(1, shares),
    });
    setAdded(true);
    // Reset the "Added" pill after a couple seconds
    setTimeout(() => setAdded(false), 2500);
  };

  if (!Number.isFinite(entry) || !Number.isFinite(stop) || entry <= stop) {
    return null;
  }

  return (
    <button
      onClick={onAdd}
      disabled={added}
      className="text-xs text-[var(--accent-bright)] hover:underline disabled:text-[var(--bull)] disabled:cursor-default"
    >
      {added ? "Added to journal ✓" : "Add to journal"}
    </button>
  );
}

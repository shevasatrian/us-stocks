"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { SearchHit } from "@/lib/types";

export function SearchBox() {
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!q || q.length < 1) {
      setHits([]);
      return;
    }
    const id = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
        if (!res.ok) return;
        const data: SearchHit[] = await res.json();
        setHits(Array.isArray(data) ? data : []);
      } catch {
        /* ignore */
      }
    }, 200);
    return () => clearTimeout(id);
  }, [q]);

  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  return (
    <div ref={wrapRef} className="relative">
      <input
        type="text"
        value={q}
        onChange={(e) => { setQ(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        placeholder="Search ticker..."
        className="w-full h-9 rounded-md bg-[var(--background-elevated)] border border-[var(--border)] px-3 text-sm placeholder:text-[var(--foreground-muted)] focus:outline-none focus:border-[var(--accent)]"
      />
      {open && hits.length > 0 && (
        <div className="absolute mt-1 w-full bg-[var(--background-card)] border border-[var(--border)] rounded-md shadow-lg overflow-hidden z-40">
          {hits.map((h) => (
            <Link
              key={h.symbol}
              href={`/stocks/${h.symbol}`}
              className="block px-3 py-2 hover:bg-[var(--background-elevated)] text-sm"
              onClick={() => { setOpen(false); setQ(""); }}
            >
              <div className="flex justify-between gap-2">
                <span className="font-medium">{h.symbol}</span>
                <span className="text-[var(--foreground-muted)] truncate">{h.name}</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

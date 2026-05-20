"use client";

import { useEffect } from "react";

const SHORTCUTS: { keys: string; desc: string }[] = [
  { keys: "/", desc: "Focus search" },
  { keys: "g h", desc: "Go to Dashboard" },
  { keys: "g s", desc: "Go to Screener" },
  { keys: "g c", desc: "Go to Chat" },
  { keys: "g j", desc: "Go to Journal" },
  { keys: "?", desc: "Show this help" },
  { keys: "Esc", desc: "Close this dialog" },
];

export function ShortcutsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60"
      onClick={onClose}
    >
      <div
        className="rounded-lg bg-[var(--background-card)] border border-[var(--border)] p-5 w-full max-w-sm mx-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-baseline justify-between mb-3">
          <h2 className="text-sm font-semibold">Keyboard shortcuts</h2>
          <button
            onClick={onClose}
            className="text-xs text-[var(--foreground-muted)] hover:text-[var(--foreground)]"
          >
            Close
          </button>
        </div>
        <table className="w-full text-sm">
          <tbody>
            {SHORTCUTS.map((s) => (
              <tr key={s.keys} className="border-t border-[var(--border)] first:border-0">
                <td className="py-1.5 font-mono text-[var(--accent-bright)]">{s.keys}</td>
                <td className="py-1.5 text-right text-[var(--foreground-muted)]">{s.desc}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

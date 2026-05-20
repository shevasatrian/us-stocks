import type { NewsItem } from "@/lib/types";
import { fmtRelativeTime } from "@/lib/formatters";

export function NewsFeed({ items }: { items: NewsItem[] }) {
  if (!items.length) {
    return (
      <div className="text-sm text-[var(--foreground-muted)]">No recent news.</div>
    );
  }
  return (
    <ul className="space-y-2">
      {items.map((n, i) => (
        <li key={`${n.link}-${i}`} className="border-b border-[var(--border)] last:border-0 pb-2">
          <a
            href={n.link}
            target="_blank"
            rel="noopener noreferrer"
            className="block hover:bg-[var(--background-elevated)] rounded -mx-2 px-2 py-1"
          >
            <div className="text-sm font-medium text-[var(--foreground)] leading-snug">
              {n.title}
            </div>
            <div className="mt-1 text-xs text-[var(--foreground-muted)] flex gap-2">
              <span>{n.publisher}</span>
              <span>·</span>
              <span>{fmtRelativeTime(n.publishedAt)}</span>
            </div>
          </a>
        </li>
      ))}
    </ul>
  );
}

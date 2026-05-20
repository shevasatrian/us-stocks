import Link from "next/link";

export default function NotFound() {
  return (
    <div className="py-24 text-center">
      <h1 className="text-3xl font-semibold mb-2">Not found</h1>
      <p className="text-sm text-[var(--foreground-muted)] mb-6">
        That ticker or page isn&apos;t available. Try searching from the header.
      </p>
      <Link href="/" className="text-[var(--accent-bright)] hover:underline">
        ← Back to dashboard
      </Link>
    </div>
  );
}

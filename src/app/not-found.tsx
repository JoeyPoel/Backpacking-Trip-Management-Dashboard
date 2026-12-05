import Link from "next/link";

/**
 * Minimalist fallback page for unmatched routes.
 */
export default function NotFoundPage() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <p className="font-mono text-xs font-semibold uppercase tracking-wider text-zinc-500">
        404 · Route Not Found
      </p>
      <h1 className="mt-2 text-xl font-semibold text-zinc-900">
        This trip page does not exist.
      </h1>
      <Link
        href="/"
        className="mt-4 rounded-lg bg-zinc-900 px-4 py-2 text-xs font-medium text-white hover:bg-zinc-800"
      >
        Return to Command Center
      </Link>
    </div>
  );
}

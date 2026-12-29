/**
 * App-wide loading skeleton providing immediate warm-stone visual feedback during route navigation.
 */
export default function Loading() {
  return (
    <div className="animate-pulse space-y-6" aria-busy="true" aria-label="Loading page">
      <div className="space-y-2 border-b border-stone-300/70 pb-4">
        <div className="h-7 w-64 rounded-lg bg-stone-300/80" />
        <div className="h-4 w-96 max-w-full rounded-md bg-stone-200" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div
            key={idx}
            className="h-28 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm"
          >
            <div className="h-3 w-24 rounded bg-stone-200" />
            <div className="mt-3 h-7 w-32 rounded bg-stone-300/70" />
            <div className="mt-2 h-3 w-40 rounded bg-stone-200/80" />
          </div>
        ))}
      </div>

      <div className="h-72 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
        <div className="h-5 w-48 rounded bg-stone-200" />
        <div className="mt-4 space-y-3">
          <div className="h-12 rounded-xl bg-stone-100" />
          <div className="h-12 rounded-xl bg-stone-100" />
          <div className="h-12 rounded-xl bg-stone-100" />
        </div>
      </div>
    </div>
  );
}

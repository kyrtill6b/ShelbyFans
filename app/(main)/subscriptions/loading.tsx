export default function SubscriptionsLoading() {
  return (
    <div className="min-h-screen py-8 px-4">
      <div className="max-w-[680px] mx-auto">
        {/* Header skeleton */}
        <div className="mb-6">
          <div className="h-8 w-40 rounded-lg bg-white/10 animate-pulse" />
          <div className="mt-2 h-4 w-48 rounded bg-white/5 animate-pulse" />
        </div>

        {/* Card skeletons */}
        <div className="flex flex-col gap-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="rounded-2xl border border-white/10 bg-white/5 p-5"
            >
              <div className="flex items-center gap-4">
                <div className="h-14 w-14 shrink-0 rounded-full bg-white/10 animate-pulse" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-32 rounded bg-white/10 animate-pulse" />
                  <div className="h-3 w-48 rounded bg-white/5 animate-pulse" />
                  <div className="flex gap-2">
                    <div className="h-5 w-20 rounded-full bg-white/10 animate-pulse" />
                    <div className="h-5 w-24 rounded-full bg-white/5 animate-pulse" />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

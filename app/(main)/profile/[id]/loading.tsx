// Profile page skeleton
export default function ProfileLoading() {
  return (
    <div className="min-h-screen py-4 animate-pulse">
      <div className="max-w-[935px] mx-auto px-4">
        {/* Profile header */}
        <div className="flex items-center gap-8 mb-10 px-4">
          <div className="w-24 h-24 md:w-36 md:h-36 rounded-full bg-surface-2 shrink-0" />
          <div className="flex-1 space-y-4">
            <div className="h-6 w-40 rounded bg-surface-2" />
            <div className="flex gap-6">
              <div className="h-4 w-16 rounded bg-surface-2" />
              <div className="h-4 w-20 rounded bg-surface-2" />
              <div className="h-4 w-20 rounded bg-surface-2" />
            </div>
            <div className="h-3 w-full max-w-xs rounded bg-surface-2" />
            <div className="h-3 w-3/4 max-w-xs rounded bg-surface-2" />
          </div>
        </div>
        {/* Posts grid */}
        <div className="grid grid-cols-3 gap-1">
          {Array.from({ length: 9 }).map((_, i) => (
            <div key={i} className="aspect-square bg-surface-2 rounded" />
          ))}
        </div>
      </div>
    </div>
  )
}

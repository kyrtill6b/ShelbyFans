// Explore grid skeleton — 3-column grid of image placeholders
export default function ExploreLoading() {
  return (
    <div className="min-h-screen py-4">
      <div className="max-w-[1200px] mx-auto px-4">
        <header className="mb-6">
          <div className="h-7 w-24 rounded bg-surface-2 animate-pulse" />
          <div className="h-4 w-56 rounded bg-surface-2 animate-pulse mt-2" />
        </header>
        <div className="grid grid-cols-3 gap-1 animate-pulse">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="aspect-square bg-surface-2 rounded" />
          ))}
        </div>
      </div>
    </div>
  )
}

// Post detail skeleton
export default function PostDetailLoading() {
  return (
    <div className="min-h-screen flex items-center justify-center p-4 animate-pulse">
      <div className="fb-card rounded-2xl overflow-hidden w-full max-w-3xl">
        <div className="md:flex">
          {/* Image side */}
          <div className="md:w-1/2 aspect-square bg-surface-2" />
          {/* Info side */}
          <div className="md:w-1/2 flex flex-col p-4 gap-4">
            {/* Author */}
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-surface-2" />
              <div className="space-y-1.5">
                <div className="h-3 w-28 rounded bg-surface-2" />
                <div className="h-2.5 w-16 rounded bg-surface-2" />
              </div>
            </div>
            {/* Caption */}
            <div className="space-y-2 flex-1">
              <div className="h-3 w-full rounded bg-surface-2" />
              <div className="h-3 w-5/6 rounded bg-surface-2" />
              <div className="h-3 w-3/4 rounded bg-surface-2" />
            </div>
            {/* Comments */}
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="flex gap-2">
                  <div className="w-7 h-7 rounded-full bg-surface-2 shrink-0" />
                  <div className="flex-1 space-y-1">
                    <div className="h-2.5 w-24 rounded bg-surface-2" />
                    <div className="h-2.5 w-full rounded bg-surface-2" />
                  </div>
                </div>
              ))}
            </div>
            {/* Actions */}
            <div className="flex gap-4 pt-2 border-t border-border/50">
              <div className="h-6 w-6 rounded bg-surface-2" />
              <div className="h-6 w-6 rounded bg-surface-2" />
              <div className="h-6 w-6 rounded bg-surface-2" />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

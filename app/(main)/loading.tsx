// Feed skeleton — mirrors the PostCard layout
function PostCardSkeleton() {
  return (
    <div className="fb-card rounded-2xl overflow-hidden mb-4 animate-pulse">
      {/* Header */}
      <div className="flex items-center gap-3 p-4">
        <div className="w-10 h-10 rounded-full bg-surface-2" />
        <div className="flex-1 space-y-2">
          <div className="h-3 w-32 rounded bg-surface-2" />
          <div className="h-2.5 w-20 rounded bg-surface-2" />
        </div>
      </div>
      {/* Image placeholder */}
      <div className="w-full aspect-square bg-surface-2" />
      {/* Actions */}
      <div className="p-4 space-y-3">
        <div className="flex gap-4">
          <div className="h-6 w-6 rounded bg-surface-2" />
          <div className="h-6 w-6 rounded bg-surface-2" />
          <div className="h-6 w-6 rounded bg-surface-2" />
        </div>
        <div className="h-3 w-24 rounded bg-surface-2" />
        <div className="h-3 w-full rounded bg-surface-2" />
        <div className="h-3 w-3/4 rounded bg-surface-2" />
      </div>
    </div>
  )
}

export default function FeedLoading() {
  return (
    <div className="min-h-screen py-4">
      <div className="max-w-[680px] mx-auto px-4">
        <PostCardSkeleton />
        <PostCardSkeleton />
        <PostCardSkeleton />
      </div>
    </div>
  )
}

import { useEffect, useRef, useState, useCallback } from 'react'

interface UseInfiniteScrollOptions {
  /** Called when the sentinel element enters the viewport */
  onLoadMore: () => void
  /** Whether there is more data to load */
  hasMore: boolean
  /** Whether a load is already in progress */
  isLoading: boolean
}

/**
 * Returns a ref to attach to a sentinel element at the bottom of a list.
 * Fires onLoadMore when it becomes visible and there is more data.
 */
export function useInfiniteScroll({ onLoadMore, hasMore, isLoading }: UseInfiniteScrollOptions) {
  const sentinelRef = useRef<HTMLDivElement | null>(null)

  const onLoadMoreRef = useRef(onLoadMore)
  onLoadMoreRef.current = onLoadMore

  useEffect(() => {
    const el = sentinelRef.current
    if (!el) return

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !isLoading) {
          onLoadMoreRef.current()
        }
      },
      { rootMargin: '200px' }
    )

    observer.observe(el)
    return () => observer.disconnect()
  }, [hasMore, isLoading])

  return sentinelRef
}

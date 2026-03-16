'use client'

import { useEffect, useState, useCallback } from 'react'
import { formatDate } from '@/lib/core/utils'

interface NotificationActor {
  id: string
  wallet_address: string
  username?: string
  display_name?: string
  avatar_url?: string
}

interface NotificationPost {
  id: string
  shelby_file_url: string
  file_type: string
  caption?: string
}

interface Notification {
  id: string
  type: 'like' | 'comment' | 'follow'
  read: boolean
  post_id: string | null
  created_at: string
  actor: NotificationActor | null
  post: NotificationPost | null
}

function notificationText(n: Notification): string {
  const name = n.actor?.display_name || n.actor?.username || 'Someone'
  switch (n.type) {
    case 'like': return `${name} liked your post`
    case 'comment': return `${name} commented on your post`
    case 'follow': return `${name} started following you`
  }
}

function NotificationItem({ n }: { n: Notification }) {
  const href = n.type === 'follow' && n.actor
    ? `/profile/${n.actor.id}`
    : n.post_id
    ? `/post/${n.post_id}`
    : '/'

  return (
    <a
      href={href}
      className={`flex items-center gap-3 px-4 py-3 hover:bg-surface-2 transition-colors ${n.read ? '' : 'bg-blue-50/60 dark:bg-blue-900/10'}`}
    >
      {/* Actor avatar */}
      <div className="w-10 h-10 rounded-full bg-surface-2 overflow-hidden shrink-0">
        {n.actor?.avatar_url ? (
          <img src={n.actor.avatar_url} alt={n.actor.display_name || n.actor.username || ''} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-sm font-semibold text-muted">
            {(n.actor?.display_name || n.actor?.username || '?')[0].toUpperCase()}
          </div>
        )}
      </div>

      {/* Text */}
      <div className="flex-1 min-w-0">
        <p className="text-sm">
          {notificationText(n)}
        </p>
        <p className="text-xs text-muted mt-0.5">{formatDate(n.created_at)}</p>
      </div>

      {/* Post thumbnail */}
      {n.post && n.post.file_type === 'image' && n.post.shelby_file_url && (
        <div className="w-10 h-10 rounded-lg overflow-hidden shrink-0 bg-surface-2">
          <img src={n.post.shelby_file_url} alt="Post" className="w-full h-full object-cover" />
        </div>
      )}

      {/* Unread dot */}
      {!n.read && (
        <span className="w-2 h-2 rounded-full bg-blue-500 shrink-0" />
      )}
    </a>
  )
}

export default function NotificationsFeed() {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [hasMore, setHasMore] = useState(false)
  const [nextCursor, setNextCursor] = useState<string | null>(null)
  const [isLoadingMore, setIsLoadingMore] = useState(false)

  const fetchNotifications = useCallback(async (cursor: string | null = null) => {
    if (cursor === null) setIsLoading(true)
    else setIsLoadingMore(true)

    try {
      const url = cursor
        ? `/api/notifications?limit=30&cursor=${encodeURIComponent(cursor)}`
        : `/api/notifications?limit=30`
      const data = await fetch(url).then(r => r.json())

      setNotifications(prev => cursor === null ? (data.notifications ?? []) : [...prev, ...(data.notifications ?? [])])
      setHasMore(data.hasMore ?? false)
      setNextCursor(data.nextCursor ?? null)
    } catch (err) {
      console.error('Failed to load notifications:', err)
    } finally {
      setIsLoading(false)
      setIsLoadingMore(false)
    }
  }, [])

  useEffect(() => {
    fetchNotifications(null)
    // Mark all as read when page is opened
    fetch('/api/notifications', { method: 'PATCH' }).catch(() => {})
  }, [fetchNotifications])

  if (isLoading) {
    return (
      <div>
        <h1 className="text-xl font-bold mb-4">Notifications</h1>
        <div className="fb-card rounded-2xl divide-y divide-border/50 animate-pulse">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3 px-4 py-3">
              <div className="w-10 h-10 rounded-full bg-surface-2" />
              <div className="flex-1 space-y-1.5">
                <div className="h-3 w-48 rounded bg-surface-2" />
                <div className="h-2.5 w-20 rounded bg-surface-2" />
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div>
      <h1 className="text-xl font-bold mb-4">Notifications</h1>
      {notifications.length === 0 ? (
        <div className="fb-card rounded-2xl flex flex-col items-center justify-center py-16 text-center gap-3">
          <svg className="w-10 h-10 text-muted/50" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 1.996a7.49 7.49 0 0 1 7.496 7.25l.004.25v4.097l1.38 3.156a1.25 1.25 0 0 1-1.145 1.75L15 18.502a3 3 0 0 1-5.995.177L9 18.499H4.265a1.25 1.25 0 0 1-1.145-1.75l1.38-3.156V9.496a7.5 7.5 0 0 1 7.5-7.5Zm1 16.5h-2a1 1 0 0 0 1.993.117L13 18.496Z" />
          </svg>
          <p className="text-sm text-muted">No notifications yet</p>
        </div>
      ) : (
        <div className="fb-card rounded-2xl overflow-hidden divide-y divide-border/50">
          {notifications.map(n => <NotificationItem key={n.id} n={n} />)}
        </div>
      )}

      {hasMore && (
        <div className="flex justify-center mt-4">
          <button
            onClick={() => nextCursor && fetchNotifications(nextCursor)}
            disabled={isLoadingMore}
            className="px-6 py-2 text-sm text-muted hover:text-foreground disabled:opacity-50"
          >
            {isLoadingMore ? 'Loading...' : 'Load more'}
          </button>
        </div>
      )}
    </div>
  )
}

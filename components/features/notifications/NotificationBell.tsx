'use client'

import { useEffect, useState, useCallback } from 'react'
import Link from 'next/link'
import { useWallet } from '@aptos-labs/wallet-adapter-react'

export default function NotificationBell() {
  const { connected } = useWallet()
  const [unreadCount, setUnreadCount] = useState(0)

  const fetchUnread = useCallback(async () => {
    if (!connected) return
    try {
      const data = await fetch('/api/notifications?limit=1').then(r => r.json())
      setUnreadCount(data.unreadCount ?? 0)
    } catch {
      // silently ignore
    }
  }, [connected])

  useEffect(() => {
    fetchUnread()
    // Poll every 60 seconds for new notifications
    const id = setInterval(fetchUnread, 60_000)
    return () => clearInterval(id)
  }, [fetchUnread])

  if (!connected) return null

  return (
    <Link
      href="/notifications"
      className="relative flex items-center justify-center w-10 h-10 rounded-full bg-gray-200 dark:bg-[#3a3b3c] hover:bg-gray-300 dark:hover:bg-[#4e4f50] transition-colors"
      aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
    >
      <svg className="w-5 h-5 text-gray-700 dark:text-gray-200" viewBox="0 0 24 24" fill="currentColor">
        <path d="M12 1.996a7.49 7.49 0 0 1 7.496 7.25l.004.25v4.097l1.38 3.156a1.25 1.25 0 0 1-1.145 1.75L15 18.502a3 3 0 0 1-5.995.177L9 18.499H4.265a1.25 1.25 0 0 1-1.145-1.75l1.38-3.156V9.496a7.5 7.5 0 0 1 7.5-7.5Zm1 16.5h-2a1 1 0 0 0 1.993.117L13 18.496Z" />
      </svg>
      {unreadCount > 0 && (
        <span className="absolute top-0.5 right-0.5 min-w-[18px] h-[18px] px-1 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center leading-none">
          {unreadCount > 99 ? '99+' : unreadCount}
        </span>
      )}
    </Link>
  )
}

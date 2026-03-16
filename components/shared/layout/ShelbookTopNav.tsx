'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { useWallet } from '@aptos-labs/wallet-adapter-react'
import { useCurrentUser } from '@/hooks/useCurrentUser'
import { XChainWalletSelector } from '@shelby-protocol/ui/components/x-chain-wallet-selector'
import clsx from 'clsx'

function IconHome(props: { className?: string }) {
  return (
    <svg className={props.className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z" />
    </svg>
  )
}

function IconExplore(props: { className?: string }) {
  return (
    <svg className={props.className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.35-4.35" strokeLinecap="round" />
    </svg>
  )
}

function IconCreators(props: { className?: string }) {
  return (
    <svg className={props.className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z" />
    </svg>
  )
}

function IconSubscriptions(props: { className?: string }) {
  return (
    <svg className={props.className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
    </svg>
  )
}

function IconMessages(props: { className?: string }) {
  return (
    <svg className={props.className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M20 2H4c-1.1 0-1.99.9-1.99 2L2 22l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z" />
    </svg>
  )
}

function IconBell(props: { className?: string }) {
  return (
    <svg className={props.className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 22c1.1 0 2-.9 2-2h-4c0 1.1.9 2 2 2zm6-6v-5c0-3.07-1.64-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.63 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z" />
    </svg>
  )
}

function IconCreate(props: { className?: string }) {
  return (
    <svg className={props.className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
      <circle cx="12" cy="12" r="10" />
      <path d="M12 8v8M8 12h8" strokeLinecap="round" />
    </svg>
  )
}

function IconSearch(props: { className?: string }) {
  return (
    <svg className={props.className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.35-4.35" strokeLinecap="round" />
    </svg>
  )
}

const navItems = [
  { label: 'Home', href: '/', icon: IconHome, match: (p: string) => p === '/' },
  { label: 'Explore', href: '/explore', icon: IconExplore, match: (p: string) => p.startsWith('/explore') },
  { label: 'Creators', href: '/creators', icon: IconCreators, match: (p: string) => p.startsWith('/creators') },
  { label: 'Subscriptions', href: '/subscriptions', icon: IconSubscriptions, match: (p: string) => p.startsWith('/subscriptions') },
  { label: 'Messages', href: '/messages', icon: IconMessages, match: (p: string) => p.startsWith('/messages') },
]

export default function ShelbookTopNav() {
  const pathname = usePathname()
  const { account } = useWallet()
  const { user } = useCurrentUser()
  const [unreadCount, setUnreadCount] = useState(0)

  useEffect(() => {
    const fetchUnread = () => {
      fetch('/api/conversations')
        .then((r) => r.json())
        .then((data) => {
          const total = (data.conversations ?? []).reduce(
            (sum: number, c: { unread_count?: number }) => sum + (c.unread_count ?? 0),
            0
          )
          setUnreadCount(total)
        })
        .catch(() => {})
    }
    fetchUnread()
    const interval = setInterval(fetchUnread, 30000)
    return () => clearInterval(interval)
  }, [])

  return (
    <header className="fixed top-0 left-0 right-0 z-50 h-16 bg-[#0f0f0f]/95 backdrop-blur-md border-b border-[#1e1e1e]">
      <div className="h-full max-w-7xl mx-auto px-4 flex items-center gap-6">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 flex-shrink-0 mr-2">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#ff5f8d] to-purple-600 flex items-center justify-center shadow-lg shadow-pink-500/30">
            <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
            </svg>
          </div>
          <span className="text-base font-bold bg-gradient-to-r from-[#ff5f8d] to-purple-400 bg-clip-text text-transparent hidden sm:block">
            ShelbyFans
          </span>
        </Link>

        {/* Center Nav Links */}
        <nav className="hidden md:flex items-center gap-1 flex-1">
          {navItems.map((item) => {
            const active = item.match(pathname)
            const Icon = item.icon
            const isMessages = item.href === '/messages'
            return (
              <Link
                key={item.href}
                href={item.href as any}
                className={clsx(
                  'relative flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium transition-colors',
                  active
                    ? 'text-[#ff5f8d] bg-[#ff5f8d]/10'
                    : 'text-[#888] hover:text-gray-200 hover:bg-[#1a1a1a]'
                )}
              >
                <Icon className="w-4 h-4" />
                <span className="hidden lg:block">{item.label}</span>
                {isMessages && unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 rounded-full bg-pink-500 text-white text-[10px] font-bold flex items-center justify-center px-1">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </Link>
            )
          })}
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-2 ml-auto">
          {/* Search — mobile only (desktop has explore link) */}
          <Link
            href="/explore"
            className="md:hidden w-9 h-9 rounded-xl flex items-center justify-center text-[#888] hover:text-gray-200 hover:bg-[#1a1a1a] transition-colors"
          >
            <IconSearch className="w-5 h-5" />
          </Link>

          {/* Bell */}
          <Link
            href="/notifications"
            className={clsx(
              'w-9 h-9 rounded-xl flex items-center justify-center transition-colors',
              pathname.startsWith('/notifications')
                ? 'text-[#ff5f8d] bg-[#ff5f8d]/10'
                : 'text-[#888] hover:text-gray-200 hover:bg-[#1a1a1a]'
            )}
          >
            <IconBell className="w-5 h-5" />
          </Link>

          {/* Create */}
          <Link
            href="/create"
            className="w-9 h-9 rounded-xl flex items-center justify-center bg-[#ff5f8d] text-white hover:brightness-110 transition-all shadow-lg shadow-pink-500/30"
          >
            <IconCreate className="w-5 h-5" />
          </Link>

          {/* Avatar */}
          {account && (
            <Link
              href={`/profile/${account.address.toString()}` as any}
              className="flex-shrink-0"
            >
              {user?.avatar_url ? (
                <img
                  src={user.avatar_url}
                  alt={user.display_name || user.username || ''}
                  className="w-8 h-8 rounded-full object-cover border-2 border-[#2a2a2a] hover:border-[#ff5f8d]/50 transition-colors"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#ff5f8d] to-purple-600 flex items-center justify-center text-white font-semibold text-xs border-2 border-[#2a2a2a] hover:border-[#ff5f8d]/50 transition-colors">
                  {account.address.toString().slice(0, 2).toUpperCase()}
                </div>
              )}
            </Link>
          )}

          {/* Wallet selector */}
          <div className="hidden sm:block">
            <XChainWalletSelector size="sm" />
          </div>
        </div>
      </div>
    </header>
  )
}

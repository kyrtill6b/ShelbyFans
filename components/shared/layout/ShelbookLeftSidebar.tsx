'use client'

import Link from 'next/link'
import type { Route } from 'next'
import { usePathname } from 'next/navigation'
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
      <path d="M20 2H4c-1.1 0-1.99.9-1.99 2L2 22l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-2 12H6v-2h12v2zm0-3H6V9h12v2zm0-3H6V6h12v2z" />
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

function IconEarnings(props: { className?: string }) {
  return (
    <svg className={props.className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1.41 16.09V20h-2.67v-1.93c-1.71-.36-3.16-1.46-3.27-3.4h1.96c.1 1.05.82 1.87 2.65 1.87 1.96 0 2.4-.98 2.4-1.59 0-.83-.44-1.61-2.67-2.14-2.48-.6-4.18-1.62-4.18-3.67 0-1.72 1.39-2.84 3.11-3.21V4h2.67v1.95c1.86.45 2.79 1.86 2.85 3.39H14.3c-.05-1.11-.64-1.87-2.22-1.87-1.5 0-2.4.68-2.4 1.64 0 .84.65 1.39 2.67 1.91s4.18 1.39 4.18 3.91c-.01 1.83-1.38 2.83-3.12 3.16z" />
    </svg>
  )
}

function IconBookmark(props: { className?: string }) {
  return (
    <svg className={props.className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M17 3H7c-1.1 0-1.99.9-1.99 2L5 21l7-3 7 3V5c0-1.1-.9-2-2-2z" />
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

function IconDashboard(props: { className?: string }) {
  return (
    <svg className={props.className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z" />
    </svg>
  )
}

export default function ShelbookLeftSidebar() {
  const pathname = usePathname()
  const { account } = useWallet()
  const { user } = useCurrentUser()

  const navItems = [
    {
      icon: <IconHome className="w-6 h-6" />,
      label: 'Home',
      href: '/',
      active: pathname === '/',
    },
    {
      icon: <IconExplore className="w-6 h-6" />,
      label: 'Explore',
      href: '/explore',
      active: pathname.startsWith('/explore'),
    },
    {
      icon: <IconSubscriptions className="w-6 h-6" />,
      label: 'Subscriptions',
      href: '/subscriptions',
      active: pathname.startsWith('/subscriptions'),
    },
    {
      icon: <IconMessages className="w-6 h-6" />,
      label: 'Messages',
      href: '/messages',
      active: pathname.startsWith('/messages'),
    },
    {
      icon: <IconBell className="w-6 h-6" />,
      label: 'Notifications',
      href: '/notifications',
      active: pathname.startsWith('/notifications'),
    },
    {
      icon: <IconBookmark className="w-6 h-6" />,
      label: 'Collections',
      href: '/collections',
      active: pathname.startsWith('/collections'),
    },
    {
      icon: <IconCreators className="w-6 h-6" />,
      label: 'Creators',
      href: '/creators',
      active: pathname.startsWith('/creators'),
    },
    {
      icon: <IconDashboard className="w-6 h-6" />,
      label: 'Dashboard',
      href: '/dashboard',
      active: pathname.startsWith('/dashboard'),
    },
  ]

  return (
    <aside className="hidden lg:flex flex-col fixed left-0 top-0 w-[245px] h-screen overflow-y-auto px-3 py-4 scrollbar-thin border-r border-[#2a2a2a] bg-[#0f0f0f] z-40">
      {/* Logo + Branding */}
      <Link href="/" className="flex items-center gap-2.5 px-3 py-3 mb-4 group">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#ff5f8d] to-purple-600 flex items-center justify-center shadow-lg shadow-pink-500/30 flex-shrink-0">
          <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
          </svg>
        </div>
        <span className="text-lg font-bold bg-gradient-to-r from-[#ff5f8d] to-purple-400 bg-clip-text text-transparent">
          ShelbyFans
        </span>
      </Link>

      {/* Navigation Items */}
      <nav className="space-y-0.5">
        {navItems.map((item, index) => (
          <Link
            key={index}
            href={item.href as Route<string>}
            className={clsx(
              'flex items-center gap-3 px-3 py-2.5 rounded-xl transition-colors',
              item.active
                ? 'bg-[#ff5f8d]/10 text-[#ff5f8d]'
                : 'text-gray-400 hover:bg-[#1a1a1a] hover:text-gray-100'
            )}
          >
            <span className={clsx(item.active ? 'text-[#ff5f8d]' : '')}>
              {item.icon}
            </span>
            <span className="font-medium text-[15px]">{item.label}</span>
            {item.active && (
              <span className="ml-auto w-1.5 h-1.5 rounded-full bg-[#ff5f8d]" />
            )}
          </Link>
        ))}
      </nav>

      <div className="my-4 border-t border-[#2a2a2a]" />

      {/* Creator Studio */}
      <div className="space-y-0.5">
        <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-widest text-[#555]">
          Creator Studio
        </p>
        <Link
          href="/create"
          className={clsx(
            'flex items-center gap-3 px-3 py-2.5 rounded-xl transition-colors',
            pathname.startsWith('/create')
              ? 'bg-[#ff5f8d]/10 text-[#ff5f8d]'
              : 'text-gray-400 hover:bg-[#1a1a1a] hover:text-gray-100'
          )}
        >
          <IconCreate className="w-6 h-6 text-[#ff5f8d]" />
          <span className="font-medium text-[15px]">New Post</span>
        </Link>
        <Link
          href={'/settings/creator' as Route<string>}
          className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-gray-400 hover:bg-[#1a1a1a] hover:text-gray-100 transition-colors"
        >
          <IconEarnings className="w-6 h-6 text-purple-400" />
          <span className="font-medium text-[15px]">Earnings</span>
        </Link>
      </div>

      {/* Spacer */}
      <div className="flex-1" />

      {/* Bottom: User Avatar + Name */}
      <div className="mt-4 border-t border-[#2a2a2a] pt-4 space-y-3">
        {account ? (
          <Link
            href={`/profile/${account.address.toString()}` as Route<string>}
            className="flex items-center gap-3 px-2 py-2 rounded-xl hover:bg-[#1a1a1a] transition-colors group"
          >
            <div className="relative flex-shrink-0">
              {user?.avatar_url ? (
                <img
                  src={user.avatar_url}
                  alt={user.display_name || user.username}
                  className="w-9 h-9 rounded-full object-cover"
                />
              ) : (
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#ff5f8d] to-purple-600 flex items-center justify-center text-white font-semibold text-sm">
                  {account.address.toString().slice(0, 2).toUpperCase()}
                </div>
              )}
              <div className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 rounded-full border-2 border-[#0f0f0f]" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-sm text-gray-100 truncate group-hover:text-white">
                {user?.display_name || user?.username || `${account.address.toString().slice(0, 6)}...`}
              </p>
              <p className="text-xs text-[#666] truncate">
                @{user?.username || account.address.toString().slice(2, 10)}
              </p>
            </div>
          </Link>
        ) : null}
        <XChainWalletSelector size="sm" />
        <p className="px-1 text-xs text-[#444]">ShelbyFans © 2026</p>
      </div>
    </aside>
  )
}

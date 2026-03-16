'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import { useWallet } from '@aptos-labs/wallet-adapter-react'
import { XChainWalletSelector } from '@shelby-protocol/ui/components/x-chain-wallet-selector'
import { useCurrentUser } from '@/hooks/useCurrentUser'
import NotificationBell from '@/components/features/notifications/NotificationBell'
import clsx from 'clsx'

function IconSearch(props: { className?: string }) {
  return (
    <svg className={props.className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3.2-3.2" strokeLinecap="round" />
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

function IconMenu(props: { className?: string }) {
  return (
    <svg className={props.className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M3 18h18v-2H3v2zm0-5h18v-2H3v2zm0-7v2h18V6H3z" />
    </svg>
  )
}

export default function ShelbookHeader() {
  const pathname = usePathname()
  const { account } = useWallet()
  const { user } = useCurrentUser()
  const [searchFocused, setSearchFocused] = useState(false)

  const isActive = (path: string) => {
    if (path === '/') return pathname === '/'
    return pathname.startsWith(path)
  }

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-[#0f0f0f] border-b border-[#2d2d2d]">
      <div className="flex items-center justify-between px-4 h-14 gap-3">

        {/* Left: Logo */}
        <div className="flex items-center gap-3 flex-shrink-0">
          <Link href="/" className="flex items-center gap-2 group">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-pink-500 to-purple-600 flex items-center justify-center shadow-lg shadow-pink-500/30">
              <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
              </svg>
            </div>
            <span className="hidden sm:block text-sm font-bold bg-gradient-to-r from-pink-400 to-purple-400 bg-clip-text text-transparent">
              ShelbyFans
            </span>
          </Link>
        </div>

        {/* Center: Search */}
        <div className={clsx(
          'flex-1 max-w-sm hidden sm:block',
          searchFocused && 'max-w-md'
        )}>
          <div className="relative">
            <IconSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#555]" />
            <input
              type="text"
              placeholder="Search creators, content..."
              className="w-full pl-9 pr-4 py-2 rounded-xl bg-[#1a1a1a] border border-[#2d2d2d] text-sm text-gray-200 placeholder-[#555] focus:outline-none focus:border-pink-500/50 transition-colors"
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setSearchFocused(false)}
            />
          </div>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-1.5 flex-shrink-0">
          <Link
            href="/create"
            className={clsx(
              'hidden sm:flex items-center justify-center w-9 h-9 rounded-xl transition-colors',
              isActive('/create')
                ? 'bg-pink-500/20 text-pink-400'
                : 'bg-[#1a1a1a] text-[#888] hover:bg-[#222] hover:text-gray-200 border border-[#2d2d2d]'
            )}
          >
            <IconCreate className="w-5 h-5" />
          </Link>

          <NotificationBell />

          {/* Profile avatar */}
          {account && (
            <Link
              href={`/profile/${account.address.toString()}`}
              className={clsx(
                'flex items-center justify-center w-9 h-9 rounded-full border-2 overflow-hidden transition-all',
                isActive(`/profile/${account.address.toString()}`)
                  ? 'border-pink-500 shadow-lg shadow-pink-500/30'
                  : 'border-[#2d2d2d] hover:border-pink-500/50'
              )}
            >
              {user?.avatar_url ? (
                <img
                  src={user.avatar_url}
                  alt={user.display_name || user.username}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-pink-500 to-purple-600 flex items-center justify-center">
                  <span className="text-white font-semibold text-xs">
                    {account.address.toString().slice(0, 2).toUpperCase()}
                  </span>
                </div>
              )}
            </Link>
          )}

          <div className="hidden sm:block">
            <XChainWalletSelector size="sm" />
          </div>

          <button className="flex items-center justify-center w-9 h-9 rounded-xl bg-[#1a1a1a] border border-[#2d2d2d] text-[#888] hover:bg-[#222] hover:text-gray-200 transition-colors md:hidden">
            <IconMenu className="w-5 h-5" />
          </button>
        </div>
      </div>
    </header>
  )
}

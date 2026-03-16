'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useWallet } from '@aptos-labs/wallet-adapter-react'
import { useCurrentUser } from '@/hooks/useCurrentUser'
import clsx from 'clsx'

type BottomItem = {
  key: string
  href: string | `#`
  label: string
  icon: React.ReactNode
  match?: (pathname: string) => boolean
}

function IconHome(props: { className?: string }) {
  return (
    <svg className={props.className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z" />
    </svg>
  )
}

function IconSearch(props: { className?: string }) {
  return (
    <svg className={props.className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3.2-3.2" strokeLinecap="round" />
    </svg>
  )
}

function IconCreate(props: { className?: string }) {
  return (
    <svg className={props.className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
      <rect x="3" y="3" width="18" height="18" rx="4" />
      <path d="M12 8v8M8 12h8" strokeLinecap="round" />
    </svg>
  )
}

function IconHeart(props: { className?: string }) {
  return (
    <svg className={props.className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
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

export default function BottomNav() {
  const pathname = usePathname()
  const { account } = useWallet()
  const { user } = useCurrentUser()

  const items: BottomItem[] = [
    {
      key: 'home',
      href: '/',
      label: 'Home',
      icon: <IconHome className="w-6 h-6" />,
      match: (p) => p === '/',
    },
    {
      key: 'explore',
      href: '/explore',
      label: 'Search',
      icon: <IconSearch className="w-6 h-6" />,
      match: (p) => p.startsWith('/explore'),
    },
    {
      key: 'create',
      href: '/create',
      label: 'Create',
      icon: <IconCreate className="w-6 h-6" />,
      match: (p) => p.startsWith('/create'),
    },
    {
      key: 'creators',
      href: '/creators',
      label: 'Creators',
      icon: <IconCreators className="w-6 h-6" />,
      match: (p) => p.startsWith('/creators'),
    },
    {
      key: 'profile',
      href: account ? `/profile/${account.address.toString()}` : '#',
      label: 'Profile',
      icon: user?.avatar_url ? (
        <img
          src={user.avatar_url}
          alt={user.display_name || user.username}
          className="w-6 h-6 rounded-full object-cover"
        />
      ) : account ? (
        <div className="w-6 h-6 rounded-full bg-gradient-to-br from-pink-500 to-purple-600 flex items-center justify-center text-white text-xs font-semibold">
          {account.address.toString().slice(0, 2).toUpperCase()}
        </div>
      ) : (
        <div className="w-6 h-6 rounded-full bg-[#333] flex items-center justify-center text-[#888] text-xs">
          U
        </div>
      ),
      match: (p) => account ? p.startsWith(`/profile/${account.address.toString()}`) : false,
    },
  ]

  return (
    <nav
      aria-label="Primary bottom navigation"
      className="bg-[#0f0f0f] border-t border-[#2d2d2d]"
    >
      <div className="flex items-center justify-around px-1 py-1">
        {items.map((item) => {
          const active = item.match ? item.match(pathname) : pathname === item.href
          const isCreateBtn = item.key === 'create'
          return (
            <Link
              key={item.key}
              href={item.href as any}
              className={clsx(
                'flex flex-col items-center justify-center gap-0.5 px-3 py-2 rounded-xl transition-colors min-w-[52px]',
                isCreateBtn
                  ? 'text-white'
                  : active
                    ? 'text-pink-400'
                    : 'text-[#666] hover:text-gray-300'
              )}
              aria-current={active ? 'page' : undefined}
            >
              <span className={clsx(
                'flex items-center justify-center',
                isCreateBtn && 'w-9 h-9 rounded-xl bg-[#ff5f8d] shadow-lg shadow-[#ff5f8d]/30'
              )}>
                {item.icon}
              </span>
              <span className="text-[10px] font-medium">{item.label}</span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}

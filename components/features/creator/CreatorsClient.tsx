'use client'

import { useState, useCallback, useEffect } from 'react'
import Link from 'next/link'
import { useDebounce } from '@/hooks/useDebounce'
import { useInfiniteScroll } from '@/hooks/useInfiniteScroll'
import SubscribeModal from '@/components/features/creator/SubscribeModal'
import type { CreatorListItem } from '@/app/api/creators/route'
import type { User, CreatorSettings } from '@/types'

interface CreatorsClientProps {
  initialCreators: CreatorListItem[]
  initialTotal: number
}

interface SubscribeTarget {
  creator: User
  settings: CreatorSettings | null
}

const LIMIT = 20

export default function CreatorsClient({ initialCreators, initialTotal }: CreatorsClientProps) {
  const [creators, setCreators] = useState<CreatorListItem[]>(initialCreators)
  const [total, setTotal] = useState(initialTotal)
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(false)
  const [subscribeTarget, setSubscribeTarget] = useState<SubscribeTarget | null>(null)

  const debouncedQuery = useDebounce(query, 300)

  const fetchCreators = useCallback(async (q: string, p: number, replace: boolean) => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(p), limit: String(LIMIT) })
      if (q.length >= 2) params.set('q', q)
      const res = await fetch(`/api/creators?${params.toString()}`)
      if (!res.ok) return
      const data = (await res.json()) as { creators: CreatorListItem[]; total: number; page: number }
      setTotal(data.total)
      setCreators((prev) => (replace ? data.creators : [...prev, ...data.creators]))
      setPage(data.page)
    } catch (err) {
      console.error('Failed to fetch creators:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  // Re-fetch when debounced search query changes
  useEffect(() => {
    void fetchCreators(debouncedQuery, 1, true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedQuery])

  const hasMore = creators.length < total
  const handleLoadMore = useCallback(() => {
    void fetchCreators(debouncedQuery, page + 1, false)
  }, [fetchCreators, debouncedQuery, page])

  const sentinelRef = useInfiniteScroll({ onLoadMore: handleLoadMore, hasMore, isLoading: loading })

  return (
    <>
      {/* Search */}
      <div className="relative mb-6">
        <svg
          className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <circle cx="11" cy="11" r="8" />
          <path d="m21 21-4.35-4.35" strokeLinecap="round" />
        </svg>
        <input
          type="search"
          placeholder="Search creators…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl pl-10 pr-4 py-2.5 text-sm text-gray-100 placeholder-gray-500 focus:outline-none focus:border-[#ff5f8d] transition-colors"
        />
      </div>

      {/* Loading skeleton (first load only) */}
      {loading && creators.length === 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="rounded-2xl bg-[#1a1a1a] animate-pulse h-52" />
          ))}
        </div>
      )}

      {/* Empty state */}
      {!loading && creators.length === 0 && (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="w-16 h-16 rounded-full bg-[#1a1a1a] flex items-center justify-center mb-4">
            <svg className="w-8 h-8 text-gray-500" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 12c2.7 0 4.8-2.1 4.8-4.8S14.7 2.4 12 2.4 7.2 4.5 7.2 7.2 9.3 12 12 12zm0 2.4c-3.2 0-9.6 1.6-9.6 4.8v2.4h19.2v-2.4c0-3.2-6.4-4.8-9.6-4.8z" />
            </svg>
          </div>
          <p className="text-gray-400 font-medium">
            {query.length >= 2 ? 'No creators found' : 'No creators yet'}
          </p>
          <p className="text-gray-600 text-sm mt-1">
            {query.length >= 2 ? 'Try a different search term' : 'Be the first to become a creator!'}
          </p>
        </div>
      )}

      {/* Creator grid */}
      {creators.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {creators.map(({ user, settings, subscribersCount }) => (
            <CreatorCard
              key={user.id}
              user={user}
              settings={settings}
              subscribersCount={subscribersCount}
              onSubscribeClick={() => setSubscribeTarget({ creator: user, settings })}
            />
          ))}
        </div>
      )}

      {/* Infinite scroll sentinel */}
      <div ref={sentinelRef} className="h-1" />

      {/* Subscribe Modal */}
      {subscribeTarget && (
        <SubscribeModal
          creator={subscribeTarget.creator}
          settings={subscribeTarget.settings}
          onClose={() => setSubscribeTarget(null)}
          onSubscribed={() => setSubscribeTarget(null)}
        />
      )}
    </>
  )
}

// ──────────────────────────────────────────────────────────────────────────────
// Creator Card
// ──────────────────────────────────────────────────────────────────────────────

interface CreatorCardProps {
  user: User
  settings: CreatorSettings | null
  subscribersCount: number
  onSubscribeClick: () => void
}

function CreatorCard({ user, settings, subscribersCount, onSubscribeClick }: CreatorCardProps) {
  const priceApt = settings?.monthly_price_apt ?? 0
  const isFree = priceApt === 0
  const displayName = user.display_name || user.username || user.wallet_address.slice(0, 10)
  const username = user.username || user.wallet_address.slice(2, 10)
  const bioExcerpt = user.bio
    ? user.bio.length > 80
      ? user.bio.slice(0, 77) + '…'
      : user.bio
    : null

  return (
    <div className="rounded-2xl bg-[#1a1a1a] border border-[#2a2a2a] overflow-hidden flex flex-col hover:border-[#3a3a3a] transition-colors">
      {/* Banner */}
      <div className="h-20 bg-gradient-to-br from-pink-900/40 via-fuchsia-900/30 to-indigo-900/40 relative flex-shrink-0">
        {settings?.banner_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={settings.banner_url}
            alt=""
            className="absolute inset-0 w-full h-full object-cover opacity-50"
          />
        )}
      </div>

      <div className="px-4 pb-4 flex flex-col flex-1 -mt-6">
        {/* Avatar */}
        <Link href={`/profile/${user.wallet_address}` as any} className="block w-fit">
          <div className="w-12 h-12 rounded-full border-2 border-[#1a1a1a] overflow-hidden bg-gradient-to-br from-pink-500 to-purple-600 flex items-center justify-center shadow-lg">
            {user.avatar_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={user.avatar_url} alt={displayName} className="w-full h-full object-cover" />
            ) : (
              <span className="text-white font-bold text-sm">
                {displayName[0].toUpperCase()}
              </span>
            )}
          </div>
        </Link>

        {/* Name / username / bio */}
        <div className="mt-2 flex-1">
          <Link href={`/profile/${user.wallet_address}` as any} className="block group">
            <p className="font-semibold text-gray-100 text-sm leading-tight group-hover:text-[#ff5f8d] transition-colors">
              {displayName}
            </p>
            <p className="text-xs text-gray-500 mt-0.5">@{username}</p>
          </Link>

          {bioExcerpt && (
            <p className="text-xs text-gray-400 mt-2 leading-relaxed">{bioExcerpt}</p>
          )}

          <p className="mt-2 text-xs text-gray-500">
            <span className="text-gray-300 font-medium">{subscribersCount}</span>{' '}
            subscriber{subscribersCount !== 1 ? 's' : ''}
          </p>
        </div>

        {/* Subscribe CTA */}
        <button
          onClick={onSubscribeClick}
          className="mt-3 w-full rounded-full bg-gradient-to-r from-pink-500 to-fuchsia-500 py-2 text-xs font-bold text-white shadow hover:brightness-110 transition"
        >
          {isFree ? 'Subscribe Free' : `Subscribe · ${priceApt} APT/mo`}
        </button>
      </div>
    </div>
  )
}

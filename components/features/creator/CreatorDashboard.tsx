'use client'

import { useEffect, useState } from 'react'
import { formatDate } from '@/lib/core/utils'
import type { DashboardStats } from '@/types'
import Link from 'next/link'

export default function CreatorDashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetch('/api/dashboard/stats')
      .then(res => res.json())
      .then((data: DashboardStats & { error?: string }) => {
        if (data.error) {
          setError(data.error)
        } else {
          setStats(data)
        }
      })
      .catch(() => setError('Failed to load dashboard'))
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <div className="flex justify-center items-center py-24">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-pink-500" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <p className="text-red-500">{error}</p>
      </div>
    )
  }

  if (!stats) return null

  return (
    <div className="max-w-4xl mx-auto px-4 pt-8 pb-24 space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Creator Dashboard</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Your earnings and subscriber overview</p>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          label="Total Earnings"
          value={`${stats.totalEarningsApt.toFixed(3)} APT`}
          icon="💎"
          accent="pink"
        />
        <StatCard
          label="Subscribers"
          value={String(stats.subscribersCount)}
          icon="👥"
          accent="fuchsia"
        />
        <StatCard
          label="Posts"
          value={String(stats.totalPosts)}
          icon="📸"
          accent="purple"
        />
        <StatCard
          label="Total Likes"
          value={String(stats.totalLikes)}
          icon="❤️"
          accent="rose"
        />
      </div>

      {/* Tips vs subscriptions breakdown */}
      <div className="rounded-2xl border border-gray-200 dark:border-[#3e4042] bg-white dark:bg-[#242526] p-5">
        <h2 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">Earnings Breakdown</h2>
        <div className="flex gap-6">
          <div>
            <p className="text-xs text-gray-500 dark:text-gray-400">From subscriptions</p>
            <p className="text-lg font-bold text-gray-900 dark:text-gray-100">
              {(stats.totalEarningsApt - stats.totalTipsApt).toFixed(3)} APT
            </p>
          </div>
          <div>
            <p className="text-xs text-gray-500 dark:text-gray-400">From tips</p>
            <p className="text-lg font-bold text-pink-500">
              {stats.totalTipsApt.toFixed(3)} APT
            </p>
          </div>
        </div>
      </div>

      {/* Recent subscribers */}
      <div className="rounded-2xl border border-gray-200 dark:border-[#3e4042] bg-white dark:bg-[#242526] p-5">
        <h2 className="font-semibold text-gray-900 dark:text-gray-100 mb-4">Recent Subscribers</h2>
        {stats.recentSubscribers.length === 0 ? (
          <p className="text-sm text-gray-500 dark:text-gray-400">No subscribers yet. Share your profile to grow your audience!</p>
        ) : (
          <ul className="space-y-3">
            {stats.recentSubscribers.map((sub) => (
              <li key={sub.id} className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Link href={`/profile/${sub.subscriber.id}`}>
                    <div className="w-9 h-9 rounded-full bg-fuchsia-500 flex items-center justify-center overflow-hidden flex-shrink-0">
                      {sub.subscriber.avatar_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={sub.subscriber.avatar_url} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-white font-semibold text-sm">
                          {(sub.subscriber.display_name || sub.subscriber.username || '?')[0].toUpperCase()}
                        </span>
                      )}
                    </div>
                  </Link>
                  <div>
                    <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                      {sub.subscriber.display_name || sub.subscriber.username || sub.subscriber.wallet_address.slice(0, 8) + '…'}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      Subscribed {formatDate(sub.started_at)}
                      {sub.expires_at && ` · expires ${formatDate(sub.expires_at)}`}
                    </p>
                  </div>
                </div>
                {sub.amount_apt != null && (
                  <span className="text-sm font-semibold text-pink-500">
                    {sub.amount_apt} APT
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Quick links */}
      <div className="flex flex-wrap gap-3">
        <Link
          href="/create"
          className="rounded-full bg-gradient-to-r from-pink-500 to-fuchsia-500 px-5 py-2.5 text-sm font-semibold text-white shadow hover:brightness-110 transition"
        >
          + Create Post
        </Link>
        <Link
          href={'/settings/creator' as any}
          className="rounded-full border border-gray-300 dark:border-[#3e4042] px-5 py-2.5 text-sm font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-[#3a3b3c] transition"
        >
          Edit Creator Settings
        </Link>
      </div>
    </div>
  )
}

function StatCard({
  label,
  value,
  icon,
  accent,
}: {
  label: string
  value: string
  icon: string
  accent: 'pink' | 'fuchsia' | 'purple' | 'rose'
}) {
  const accentBg = {
    pink: 'bg-pink-50 dark:bg-pink-900/20',
    fuchsia: 'bg-fuchsia-50 dark:bg-fuchsia-900/20',
    purple: 'bg-purple-50 dark:bg-purple-900/20',
    rose: 'bg-rose-50 dark:bg-rose-900/20',
  }[accent]

  return (
    <div className={`rounded-2xl border border-gray-200 dark:border-[#3e4042] ${accentBg} p-4`}>
      <div className="text-2xl mb-2">{icon}</div>
      <p className="text-xl font-bold text-gray-900 dark:text-gray-100 truncate">{value}</p>
      <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{label}</p>
    </div>
  )
}

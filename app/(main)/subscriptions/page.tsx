import Link from 'next/link'
import Image from 'next/image'
import { createServerClient } from '@/lib/core/supabase'
import { getSession } from '@/lib/features/auth'
import type { User, CreatorSettings, Subscription } from '@/types'
import { truncateAddress } from '@/lib/core/utils'

interface SubscriptionWithCreator {
  subscription: Subscription
  creator: User
  settings: CreatorSettings | null
}

async function fetchSubscriptions(userId: string): Promise<SubscriptionWithCreator[]> {
  try {
    const supabase = createServerClient()

    const { data: subs, error } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('subscriber_id', userId)
      .eq('status', 'active')
      .order('started_at', { ascending: false })

    if (error || !subs || subs.length === 0) return []

    const creatorIds = subs.map((s) => s.creator_id)

    const [usersResult, settingsResult] = await Promise.all([
      supabase
        .from('users')
        .select('id, wallet_address, username, display_name, avatar_url, bio, role, created_at, updated_at')
        .in('id', creatorIds),
      supabase.from('creator_settings').select('*').in('user_id', creatorIds),
    ])

    const userMap = new Map<string, User>()
    for (const u of usersResult.data ?? []) {
      userMap.set(u.id, u as User)
    }

    const settingsMap = new Map<string, CreatorSettings>()
    for (const s of settingsResult.data ?? []) {
      settingsMap.set(s.user_id, s as CreatorSettings)
    }

    return subs
      .map((sub) => {
        const creator = userMap.get(sub.creator_id)
        if (!creator) return null
        return {
          subscription: sub as Subscription,
          creator,
          settings: settingsMap.get(sub.creator_id) ?? null,
        }
      })
      .filter((s): s is SubscriptionWithCreator => s !== null)
  } catch {
    return []
  }
}

function formatExpiry(expiresAt?: string): string {
  if (!expiresAt) return 'No expiry'
  const date = new Date(expiresAt)
  const now = new Date()
  const diffMs = date.getTime() - now.getTime()
  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24))
  if (diffDays <= 0) return 'Expired'
  if (diffDays === 1) return 'Expires tomorrow'
  if (diffDays <= 7) return `Expires in ${diffDays} days`
  return `Expires ${date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`
}

function SubscriptionCard({ item }: { item: SubscriptionWithCreator }) {
  const { subscription, creator, settings } = item
  const displayName = creator.display_name || creator.username || truncateAddress(creator.wallet_address)
  const expiryText = formatExpiry(subscription.expires_at)
  const isExpiringSoon =
    subscription.expires_at
      ? new Date(subscription.expires_at).getTime() - Date.now() < 7 * 24 * 60 * 60 * 1000
      : false

  return (
    <Link
      href={`/profile/${creator.id}`}
      className="group block rounded-2xl border border-white/10 bg-white/5 p-5 transition-all hover:border-fuchsia-500/40 hover:bg-white/8"
    >
      <div className="flex items-center gap-4">
        {/* Avatar */}
        <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-full border-2 border-fuchsia-500/30 bg-white/10">
          {creator.avatar_url ? (
            <Image
              src={creator.avatar_url}
              alt={displayName}
              fill
              className="object-cover"
              sizes="56px"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-xl font-bold text-fuchsia-400">
              {displayName.charAt(0).toUpperCase()}
            </div>
          )}
        </div>

        {/* Info */}
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold text-gray-100 group-hover:text-fuchsia-300 transition-colors">
            {displayName}
          </p>
          {settings?.tagline && (
            <p className="truncate text-sm text-gray-500 mt-0.5">{settings.tagline}</p>
          )}
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            {settings?.monthly_price_apt != null && (
              <span className="inline-flex items-center rounded-full bg-fuchsia-500/15 px-2.5 py-0.5 text-xs font-medium text-fuchsia-300">
                {Number(settings.monthly_price_apt).toFixed(2)} APT/mo
              </span>
            )}
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                isExpiringSoon
                  ? 'bg-amber-500/15 text-amber-300'
                  : 'bg-emerald-500/15 text-emerald-300'
              }`}
            >
              {expiryText}
            </span>
          </div>
        </div>

        {/* Arrow */}
        <svg
          className="h-5 w-5 shrink-0 text-gray-600 transition-colors group-hover:text-fuchsia-400"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={1.5}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
        </svg>
      </div>
    </Link>
  )
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-fuchsia-500/10">
        <svg
          className="h-8 w-8 text-fuchsia-400"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={1.5}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z"
          />
        </svg>
      </div>
      <h2 className="text-lg font-semibold text-gray-200">No active subscriptions</h2>
      <p className="mt-1 text-sm text-gray-500">
        Subscribe to creators to see them here.
      </p>
      <Link
        href="/creators"
        className="mt-6 inline-flex items-center rounded-full bg-gradient-to-r from-pink-500 to-fuchsia-500 px-6 py-2.5 text-sm font-semibold text-white shadow-lg transition-opacity hover:opacity-90"
      >
        Discover creators
      </Link>
    </div>
  )
}

function UnauthenticatedState() {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <p className="text-gray-400">Connect your wallet to view your subscriptions.</p>
    </div>
  )
}

export default async function SubscriptionsPage() {
  const session = await getSession()

  if (!session) {
    return (
      <div className="min-h-screen py-8 px-4">
        <div className="max-w-[680px] mx-auto">
          <h1 className="text-2xl font-bold text-gray-100 mb-2">Subscriptions</h1>
          <UnauthenticatedState />
        </div>
      </div>
    )
  }

  const subscriptions = await fetchSubscriptions(session.userId)

  return (
    <div className="min-h-screen py-8 px-4">
      <div className="max-w-[680px] mx-auto">
        <header className="mb-6">
          <h1 className="text-2xl font-bold text-gray-100">Subscriptions</h1>
          <p className="text-gray-500 text-sm mt-1">
            {subscriptions.length > 0
              ? `${subscriptions.length} active subscription${subscriptions.length !== 1 ? 's' : ''}`
              : 'Your active subscriptions will appear here.'}
          </p>
        </header>

        {subscriptions.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="flex flex-col gap-3">
            {subscriptions.map((item) => (
              <SubscriptionCard key={item.subscription.id} item={item} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

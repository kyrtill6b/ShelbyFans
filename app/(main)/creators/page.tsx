import { createServerClient } from '@/lib/core/supabase'
import CreatorsClient from '@/components/features/creator/CreatorsClient'
import type { CreatorListItem } from '@/app/api/creators/route'
import type { User, CreatorSettings } from '@/types'

async function fetchInitialCreators(): Promise<{ creators: CreatorListItem[]; total: number }> {
  try {
    const supabase = createServerClient()

    const { data: users, error, count } = await supabase
      .from('users')
      .select('id, wallet_address, username, display_name, avatar_url, bio, role, created_at, updated_at', { count: 'exact' })
      .eq('role', 'creator')
      .order('created_at', { ascending: false })
      .range(0, 19)

    if (error || !users || users.length === 0) {
      return { creators: [], total: 0 }
    }

    const userIds = users.map((u) => u.id)

    const [settingsResult, subsResult] = await Promise.all([
      supabase.from('creator_settings').select('*').in('user_id', userIds),
      supabase
        .from('subscriptions')
        .select('creator_id')
        .in('creator_id', userIds)
        .eq('status', 'active'),
    ])

    const settingsMap = new Map<string, CreatorSettings>()
    for (const s of settingsResult.data ?? []) {
      settingsMap.set(s.user_id, s as CreatorSettings)
    }

    const subsCountMap = new Map<string, number>()
    for (const sub of subsResult.data ?? []) {
      subsCountMap.set(sub.creator_id, (subsCountMap.get(sub.creator_id) ?? 0) + 1)
    }

    const creators: CreatorListItem[] = (users as User[]).map((user) => ({
      user,
      settings: settingsMap.get(user.id) ?? null,
      subscribersCount: subsCountMap.get(user.id) ?? 0,
    }))

    return { creators, total: count ?? 0 }
  } catch {
    return { creators: [], total: 0 }
  }
}

export default async function CreatorsPage() {
  const { creators, total } = await fetchInitialCreators()

  return (
    <div className="min-h-screen py-4">
      <div className="max-w-[900px] mx-auto px-4">
        <header className="mb-6">
          <h1 className="text-2xl font-bold text-gray-100">Creators</h1>
          <p className="text-gray-400 text-sm mt-1">
            Discover and subscribe to your favourite creators
          </p>
        </header>
        <CreatorsClient initialCreators={creators} initialTotal={total} />
      </div>
    </div>
  )
}

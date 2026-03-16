import { NextResponse } from 'next/server'
import { createServerClient } from '@/lib/core/supabase'
import { getSession } from '@/lib/features/auth'
import type { User, CreatorSettings, Subscription } from '@/types'

export interface SubscriptionWithCreator {
  subscription: Subscription
  creator: User
  settings: CreatorSettings | null
}

// GET /api/subscriptions — return current user's active subscriptions with creator info
export async function GET() {
  try {
    const session = await getSession()

    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const supabase = createServerClient()

    // Fetch active subscriptions for this user
    const { data: subs, error: subsError } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('subscriber_id', session.userId)
      .eq('status', 'active')
      .order('started_at', { ascending: false })

    if (subsError) {
      console.error('Error fetching subscriptions:', subsError)
      return NextResponse.json({ subscriptions: [] })
    }

    if (!subs || subs.length === 0) {
      return NextResponse.json({ subscriptions: [] })
    }

    const creatorIds = subs.map((s) => s.creator_id)

    // Fetch creator profiles and settings in parallel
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

    const subscriptions: SubscriptionWithCreator[] = subs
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

    return NextResponse.json({ subscriptions })
  } catch (error: unknown) {
    console.error('Error fetching subscriptions:', error)
    return NextResponse.json({ subscriptions: [] })
  }
}

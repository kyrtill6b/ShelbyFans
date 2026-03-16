import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/core/supabase'
import type { User, CreatorSettings } from '@/types'

export interface CreatorListItem {
  user: User
  settings: CreatorSettings | null
  subscribersCount: number
}

// GET /api/creators — list all creator accounts with settings + subscriber count
// Query params: q (search), page (1-based), limit (default 20)
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const q = searchParams.get('q')?.trim() ?? ''
  const page = Math.max(1, parseInt(searchParams.get('page') ?? '1', 10))
  const limit = Math.min(50, Math.max(1, parseInt(searchParams.get('limit') ?? '20', 10)))
  const offset = (page - 1) * limit

  try {
    const supabase = createServerClient()

    // Build user query — only creators
    let userQuery = supabase
      .from('users')
      .select('id, wallet_address, username, display_name, avatar_url, bio, role, created_at, updated_at', { count: 'exact' })
      .eq('role', 'creator')
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1)

    if (q.length >= 2) {
      const pattern = `%${q}%`
      userQuery = userQuery.or(`username.ilike.${pattern},display_name.ilike.${pattern}`)
    }

    const { data: users, error: usersError, count } = await userQuery

    if (usersError) {
      console.error('Error fetching creators:', usersError)
      return NextResponse.json({ creators: [], total: 0, page, limit })
    }

    if (!users || users.length === 0) {
      return NextResponse.json({ creators: [], total: count ?? 0, page, limit })
    }

    const userIds = users.map((u) => u.id)

    // Fetch settings and subscriber counts in parallel
    const [settingsResult, subsResult] = await Promise.all([
      supabase
        .from('creator_settings')
        .select('*')
        .in('user_id', userIds),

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

    return NextResponse.json({ creators, total: count ?? 0, page, limit })
  } catch (error: unknown) {
    console.error('Error listing creators:', error)
    return NextResponse.json({ creators: [], total: 0, page, limit })
  }
}

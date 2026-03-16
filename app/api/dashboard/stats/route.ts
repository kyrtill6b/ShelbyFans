import { NextResponse } from 'next/server'
import { supabase } from '@/lib/core/supabase'
import { getSession } from '@/lib/features/auth'

// GET /api/dashboard/stats — creator earnings, subscriber count, post/like/tip aggregates
export async function GET() {
  try {
    const session = await getSession()

    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const creatorId = session.userId

    const [
      subscribersResult,
      postsResult,
      likesResult,
      tipsResult,
      subscriptionEarningsResult,
      recentSubscribersResult,
    ] = await Promise.all([
      // Active subscribers
      supabase
        .from('subscriptions')
        .select('id', { count: 'exact', head: true })
        .eq('creator_id', creatorId)
        .eq('status', 'active'),

      // Total posts
      supabase
        .from('posts')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', creatorId),

      // Total likes on creator's posts
      supabase
        .from('likes')
        .select('post_id', { count: 'exact', head: true })
        .in(
          'post_id',
          // subquery via filter — fetch post ids
          (
            await supabase
              .from('posts')
              .select('id')
              .eq('user_id', creatorId)
          ).data?.map(p => p.id) ?? []
        ),

      // Tips totals
      supabase
        .from('tips')
        .select('amount_apt')
        .eq('creator_id', creatorId),

      // Subscription earnings
      supabase
        .from('subscriptions')
        .select('amount_apt')
        .eq('creator_id', creatorId),

      // Recent subscribers (last 10)
      supabase
        .from('subscriptions')
        .select(`
          id,
          started_at,
          expires_at,
          amount_apt,
          subscriber:users!subscriptions_subscriber_id_fkey (
            id,
            wallet_address,
            username,
            display_name,
            avatar_url
          )
        `)
        .eq('creator_id', creatorId)
        .order('started_at', { ascending: false })
        .limit(10),
    ])

    const totalTipsApt = tipsResult.data?.reduce((sum, t) => sum + (Number(t.amount_apt) || 0), 0) ?? 0
    const totalSubsApt = subscriptionEarningsResult.data?.reduce((sum, s) => sum + (Number(s.amount_apt) || 0), 0) ?? 0

    return NextResponse.json({
      totalEarningsApt: totalTipsApt + totalSubsApt,
      subscribersCount: subscribersResult.count ?? 0,
      totalPosts: postsResult.count ?? 0,
      totalLikes: likesResult.count ?? 0,
      totalTipsApt,
      recentSubscribers: recentSubscribersResult.data ?? [],
    })
  } catch (error: unknown) {
    console.error('Error fetching dashboard stats:', error)
    const msg = error instanceof Error ? error.message : 'Failed to fetch dashboard stats'
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}

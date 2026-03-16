import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/core/supabase'
import { getSession } from '@/lib/features/auth'

/** Redact shelby_file_url for posts the viewer doesn't have access to. */
function applyPaywall<T extends {
  id: string
  user_id: string
  is_premium?: boolean
  shelby_file_url?: string
  unlock_price_apt?: number | null
  access?: boolean
}>(post: T, accessSet: Set<string>, currentUserId: string | undefined): T {
  if (!post.is_premium) return { ...post, access: true }
  if (post.user_id === currentUserId) return { ...post, access: true }
  if (accessSet.has(post.id)) return { ...post, access: true }

  // Redact media URL — only caption, counts, and unlock_price_apt remain visible
  return {
    ...post,
    shelby_file_url: '',
    access: false,
  }
}

export async function GET(request: NextRequest) {
  try {
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
      console.error('Missing Supabase environment variables')
      return NextResponse.json({ error: 'Database configuration error', posts: [] }, { status: 500 })
    }

    const session = await getSession()
    const currentUserId = session?.userId

    const { searchParams } = new URL(request.url)
    const userIdFilter = searchParams.get('userId')
    const cursor = searchParams.get('cursor') // ISO timestamp — return posts older than this
    const limit = Math.min(parseInt(searchParams.get('limit') ?? '12', 10), 50)

    let query = supabase
      .from('posts')
      .select(`
        *,
        user:users!posts_user_id_fkey (
          id,
          wallet_address,
          username,
          display_name,
          avatar_url,
          role
        )
      `)
      .order('created_at', { ascending: false })
      .limit(limit)

    if (userIdFilter) {
      // If it looks like a wallet address, resolve to UUID first
      let resolvedUserId = userIdFilter
      if (userIdFilter.startsWith('0x') && userIdFilter.length > 20) {
        const { data: userRow } = await supabase
          .from('users')
          .select('id')
          .eq('wallet_address', userIdFilter)
          .single()
        if (!userRow) {
          return NextResponse.json({ posts: [], hasMore: false, nextCursor: null })
        }
        resolvedUserId = userRow.id
      }
      query = query.eq('user_id', resolvedUserId)
    }

    if (cursor) {
      query = query.lt('created_at', cursor)
    }

    const { data: posts, error } = await query

    if (error) {
      console.error('Error fetching posts:', error)
      return NextResponse.json({ error: error.message, posts: [] }, { status: 200 })
    }

    if (!posts || posts.length === 0) {
      return NextResponse.json({ posts: [] })
    }

    const postIds = posts.map(p => p.id)

    // Collect IDs of premium posts to check access for
    const premiumPostIds = posts.filter(p => p.is_premium).map(p => p.id)

    const [likesData, commentsData, userLikesData, tipsData, unlockedData, subscriptionData] =
      await Promise.all([
        supabase.from('likes').select('post_id').in('post_id', postIds),
        supabase.from('comments').select('post_id').in('post_id', postIds),

        currentUserId
          ? supabase
              .from('likes')
              .select('post_id')
              .eq('user_id', currentUserId)
              .in('post_id', postIds)
          : Promise.resolve({ data: [] }),

        // Tips totals per post
        supabase
          .from('tips')
          .select('post_id, amount_apt')
          .in('post_id', postIds),

        // Posts unlocked via per-post tip by current user
        currentUserId && premiumPostIds.length > 0
          ? supabase
              .from('tips')
              .select('post_id')
              .eq('tipper_id', currentUserId)
              .in('post_id', premiumPostIds)
          : Promise.resolve({ data: [] }),

        // Active subscriptions — check creator_id of premium posts
        currentUserId && premiumPostIds.length > 0
          ? supabase
              .from('subscriptions')
              .select('creator_id')
              .eq('subscriber_id', currentUserId)
              .eq('status', 'active')
          : Promise.resolve({ data: [] }),
      ])

    // Build access set (post IDs the current user can view)
    const subscribedCreatorIds = new Set(subscriptionData.data?.map(s => s.creator_id) ?? [])
    const unlockedPostIds = new Set(unlockedData.data?.map(u => u.post_id) ?? [])

    const accessSet = new Set<string>()
    for (const post of posts) {
      if (!post.is_premium) continue
      if (unlockedPostIds.has(post.id)) { accessSet.add(post.id); continue }
      if (subscribedCreatorIds.has(post.user_id)) accessSet.add(post.id)
    }

    // Aggregate counts
    const likesCount: Record<string, number> = {}
    const commentsCount: Record<string, number> = {}
    const tipsTotal: Record<string, number> = {}
    const userLikes = new Set(userLikesData.data?.map(l => l.post_id) ?? [])

    likesData.data?.forEach(l => { likesCount[l.post_id] = (likesCount[l.post_id] || 0) + 1 })
    commentsData.data?.forEach(c => { commentsCount[c.post_id] = (commentsCount[c.post_id] || 0) + 1 })
    tipsData.data?.forEach(t => { tipsTotal[t.post_id] = (tipsTotal[t.post_id] || 0) + Number(t.amount_apt) })

    const enrichedPosts = posts.map(post => {
      const enriched = {
        ...post,
        likes_count: likesCount[post.id] || 0,
        comments_count: commentsCount[post.id] || 0,
        is_liked: userLikes.has(post.id),
        tips_total: tipsTotal[post.id] || 0,
      }
      return applyPaywall(enriched, accessSet, currentUserId)
    })

    return NextResponse.json({
      posts: enrichedPosts,
      hasMore: enrichedPosts.length === limit,
      nextCursor: enrichedPosts.length > 0
        ? enrichedPosts[enrichedPosts.length - 1].created_at
        : null,
    })
  } catch (error: unknown) {
    console.error('Error in posts API:', error)
    const msg = error instanceof Error ? error.message : 'Failed to fetch posts'
    return NextResponse.json({ error: msg, posts: [] }, { status: 200 })
  }
}

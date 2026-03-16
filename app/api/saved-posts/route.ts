import { NextResponse } from 'next/server'
import { createServerClient } from '@/lib/core/supabase'
import { getSession } from '@/lib/features/auth'
import type { Post, User } from '@/types'

// GET /api/saved-posts — return current user's saved posts with post + user info
export async function GET() {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const supabase = createServerClient()

    // Fetch saved post IDs ordered by when they were saved
    const { data: saved, error: savedError } = await supabase
      .from('saved_posts')
      .select('post_id, created_at')
      .eq('user_id', session.userId)
      .order('created_at', { ascending: false })

    if (savedError) {
      console.error('Error fetching saved posts:', savedError)
      return NextResponse.json({ posts: [] })
    }

    if (!saved || saved.length === 0) {
      return NextResponse.json({ posts: [] })
    }

    const postIds = saved.map((s) => s.post_id)

    // Fetch posts with user data
    const { data: posts, error: postsError } = await supabase
      .from('posts')
      .select(`
        *,
        user:users!posts_user_id_fkey (
          id,
          wallet_address,
          username,
          display_name,
          avatar_url,
          role,
          created_at,
          updated_at
        )
      `)
      .in('id', postIds)

    if (postsError) {
      console.error('Error fetching post data:', postsError)
      return NextResponse.json({ posts: [] })
    }

    // Preserve saved order and attach is_saved flag
    const postMap = new Map<string, Post & { user?: User }>()
    for (const p of posts ?? []) {
      postMap.set(p.id, p as Post & { user?: User })
    }

    const orderedPosts = postIds
      .map((id) => {
        const post = postMap.get(id)
        if (!post) return null
        return { ...post, is_saved: true }
      })
      .filter((p): p is Post & { is_saved: boolean } => p !== null)

    return NextResponse.json({ posts: orderedPosts })
  } catch (error: unknown) {
    console.error('Error fetching saved posts:', error)
    return NextResponse.json({ posts: [] })
  }
}

import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/core/supabase'
import { getCurrentUser, getSession } from '@/lib/features/auth'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    const { data: post, error } = await supabase
      .from('posts')
      .select(`
        *,
        user:users(*)
      `)
      .eq('id', id)
      .single()

    if (error || !post) {
      return NextResponse.json(
        { error: 'Post not found' },
        { status: 404 }
      )
    }

    const currentUser = await getCurrentUser()
    const session = await getSession()
    const currentUserId = session?.userId

    // Get likes and comments counts
    const [likesResult, commentsResult] = await Promise.all([
      supabase.from('likes').select('user_id').eq('post_id', id),
      supabase.from('comments').select('id').eq('post_id', id),
    ])

    post.likes_count = likesResult.data?.length || 0
    post.comments_count = commentsResult.data?.length || 0

    if (currentUser) {
      post.is_liked = likesResult.data?.some(l => l.user_id === currentUser.id) ?? false
    } else {
      post.is_liked = false
    }

    // Paywall: redact media if premium and no access
    if (post.is_premium && post.user_id !== currentUserId) {
      let hasAccess = false

      if (currentUserId) {
        const [unlockedResult, subResult] = await Promise.all([
          supabase.from('tips').select('id').eq('post_id', id).eq('tipper_id', currentUserId).maybeSingle(),
          supabase.from('subscriptions').select('id').eq('subscriber_id', currentUserId).eq('creator_id', post.user_id).eq('status', 'active').maybeSingle(),
        ])
        hasAccess = !!(unlockedResult.data || subResult.data)
      }

      post.access = hasAccess
      if (!hasAccess) {
        post.shelby_file_url = ''
      }
    } else {
      post.access = true
    }

    return NextResponse.json({ post })
  } catch (error: unknown) {
    console.error('Error fetching post:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to fetch post' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const { id } = await params

    // Check if user owns the post
    const { data: post } = await supabase
      .from('posts')
      .select('user_id')
      .eq('id', id)
      .single()

    if (!post || post.user_id !== user.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 403 }
      )
    }

    const { error } = await supabase
      .from('posts')
      .delete()
      .eq('id', id)

    if (error) {
      throw error
    }

    return NextResponse.json({ success: true })
  } catch (error: unknown) {
    console.error('Error deleting post:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to delete post' },
      { status: 500 }
    )
  }
}

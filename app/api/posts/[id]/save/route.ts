import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/core/supabase'
import { getCurrentUser } from '@/lib/features/auth'

// POST /api/posts/[id]/save — toggle save on a post
export async function POST(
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

    const { id: postId } = await params

    // Check if already saved
    const { data: existing } = await supabase
      .from('saved_posts')
      .select('id')
      .eq('post_id', postId)
      .eq('user_id', user.id)
      .single()

    if (existing) {
      // Unsave
      const { error } = await supabase
        .from('saved_posts')
        .delete()
        .eq('post_id', postId)
        .eq('user_id', user.id)

      if (error) throw error
      return NextResponse.json({ success: true, saved: false })
    }

    // Save
    const { error } = await supabase.from('saved_posts').insert({
      post_id: postId,
      user_id: user.id,
    })

    if (error) throw error
    return NextResponse.json({ success: true, saved: true })
  } catch (error: unknown) {
    console.error('Error toggling save:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to save post' },
      { status: 500 }
    )
  }
}

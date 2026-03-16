import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/core/supabase'
import { getCurrentUser } from '@/lib/features/auth'

// POST /api/stories/[id]/view — record that the current user viewed a story
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id: storyId } = await params

    // Upsert — ignore if already viewed
    const { error } = await supabase.from('story_views').upsert(
      { story_id: storyId, user_id: user.id },
      { onConflict: 'story_id,user_id', ignoreDuplicates: true }
    )

    if (error) throw error

    return NextResponse.json({ success: true })
  } catch (error: unknown) {
    console.error('Error recording story view:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to record view' },
      { status: 500 }
    )
  }
}

import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser, getSession } from '@/lib/features/auth'
import { supabase } from '@/lib/core/supabase'
import { normalizeText } from '@/lib/core/utils'

export async function POST(request: NextRequest) {
  try {
    // Check authentication
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Parse request body
    const body = await request.json()
    const { caption, shelbyFileId, shelbyFileUrl, fileType, mediaWidth, mediaHeight } = body

    if (!shelbyFileId || !shelbyFileUrl || !fileType) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    // Save story metadata to Supabase
    const { data: story, error } = await supabase
      .from('stories')
      .insert({
        user_id: user.id,
        shelby_file_id: shelbyFileId,
        shelby_file_url: shelbyFileUrl,
        file_type: fileType,
        caption: caption ? normalizeText(caption) : null,
        media_width: mediaWidth || null,
        media_height: mediaHeight || null,
      })
      .select()
      .single()

    if (error) {
      console.error('Error saving story:', error)
      return NextResponse.json(
        { error: 'Failed to save story' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      story,
    })
  } catch (error: unknown) {
    console.error('Story upload error:', error)
    const errorMessage = error instanceof Error ? error.message : 'Story upload failed'
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    )
  }
}

// GET endpoint to fetch active stories (not expired), grouped by user
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const userIdFilter = searchParams.get('userId')

    // Also fetch the current user's story view records
    const session = await getSession()

    let query = supabase
      .from('stories')
      .select(`
        *,
        user:users!stories_user_id_fkey (
          id,
          wallet_address,
          username,
          display_name,
          avatar_url,
          role
        )
      `)
      .gte('expires_at', new Date().toISOString())
      .order('created_at', { ascending: false })

    if (userIdFilter) {
      query = query.eq('user_id', userIdFilter)
    }

    const { data: stories, error } = await query

    if (error) {
      console.error('Error fetching stories:', error)
      return NextResponse.json({ stories: [] })
    }

    // Annotate with viewed status for the current user
    if (session && stories && stories.length > 0) {
      const storyIds = stories.map((s) => s.id)
      const { data: views } = await supabase
        .from('story_views')
        .select('story_id')
        .eq('user_id', session.userId)
        .in('story_id', storyIds)

      const viewedSet = new Set((views ?? []).map((v) => v.story_id))
      return NextResponse.json({
        stories: stories.map((s) => ({ ...s, is_viewed: viewedSet.has(s.id) })),
      })
    }

    return NextResponse.json({ stories: stories || [] })
  } catch (error: unknown) {
    console.error('Error:', error)
    return NextResponse.json({ stories: [] })
  }
}

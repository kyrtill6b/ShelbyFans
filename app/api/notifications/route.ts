import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/core/supabase'
import { getCurrentUser } from '@/lib/features/auth'

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized', notifications: [] }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const limit = Math.min(parseInt(searchParams.get('limit') ?? '30', 10), 50)
    const cursor = searchParams.get('cursor')

    const supabase = createServerClient()

    let query = supabase
      .from('notifications')
      .select(`
        id, type, read, post_id, created_at,
        actor:users!notifications_actor_id_fkey (
          id, wallet_address, username, display_name, avatar_url
        ),
        post:posts!notifications_post_id_fkey (
          id, shelby_file_url, file_type, caption
        )
      `)
      .eq('recipient_id', user.id)
      .order('created_at', { ascending: false })
      .limit(limit)

    if (cursor) {
      query = query.lt('created_at', cursor)
    }

    const { data, error } = await query

    if (error) throw error

    const unreadCount = await supabase
      .from('notifications')
      .select('*', { count: 'exact', head: true })
      .eq('recipient_id', user.id)
      .eq('read', false)

    return NextResponse.json({
      notifications: data ?? [],
      unreadCount: unreadCount.count ?? 0,
      hasMore: (data?.length ?? 0) === limit,
      nextCursor: data && data.length > 0 ? data[data.length - 1].created_at : null,
    })
  } catch (err) {
    console.error('Notifications GET error:', err)
    return NextResponse.json({ notifications: [], unreadCount: 0 })
  }
}

/** Mark all notifications as read */
export async function PATCH(_request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const supabase = createServerClient()
    const { error } = await supabase
      .from('notifications')
      .update({ read: true })
      .eq('recipient_id', user.id)
      .eq('read', false)

    if (error) throw error
    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('Notifications PATCH error:', err)
    return NextResponse.json({ error: 'Failed to mark notifications as read' }, { status: 500 })
  }
}

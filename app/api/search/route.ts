import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/core/supabase'
import type { User, Post } from '@/types'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const q = searchParams.get('q')?.trim()

  if (!q || q.length < 2) {
    return NextResponse.json({ users: [], posts: [] })
  }

  const pattern = `%${q}%`

  try {
    const [usersResult, postsResult] = await Promise.all([
      supabase
        .from('users')
        .select('id, wallet_address, username, display_name, avatar_url, bio, role, created_at, updated_at')
        .or(`username.ilike.${pattern},display_name.ilike.${pattern}`)
        .limit(10),

      supabase
        .from('posts')
        .select(`
          id, user_id, shelby_file_id, shelby_file_url, file_type,
          caption, is_premium, created_at, updated_at,
          user:users!posts_user_id_fkey (
            id, wallet_address, username, display_name, avatar_url, role
          )
        `)
        .ilike('caption', pattern)
        .eq('is_premium', false)
        .order('created_at', { ascending: false })
        .limit(20),
    ])

    return NextResponse.json({
      users: (usersResult.data ?? []) as unknown as User[],
      posts: (postsResult.data ?? []) as unknown as Post[],
    })
  } catch (err) {
    console.error('Search error:', err)
    return NextResponse.json({ users: [], posts: [] })
  }
}

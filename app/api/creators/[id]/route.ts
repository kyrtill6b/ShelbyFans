import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/core/supabase'
import { getSession } from '@/lib/features/auth'

// GET /api/creators/[id] — creator profile with settings, subscriber count, subscription status
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const session = await getSession()
    const currentUserId = session?.userId

    // Resolve by UUID or wallet address
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
    const userQuery = isUuid
      ? supabase.from('users').select('*').eq('id', id).single()
      : supabase.from('users').select('*').eq('wallet_address', id).single()

    const { data: user, error: userError } = await userQuery

    if (userError || !user) {
      return NextResponse.json({ error: 'Creator not found' }, { status: 404 })
    }

    const [settingsResult, subscribersResult, postsResult, followersResult, followingResult, subscriptionResult] =
      await Promise.all([
        supabase
          .from('creator_settings')
          .select('*')
          .eq('user_id', user.id)
          .single(),

        supabase
          .from('subscriptions')
          .select('id', { count: 'exact', head: true })
          .eq('creator_id', user.id)
          .eq('status', 'active'),

        supabase
          .from('posts')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', user.id),

        supabase
          .from('follows')
          .select('id', { count: 'exact', head: true })
          .eq('following_id', user.id),

        supabase
          .from('follows')
          .select('id', { count: 'exact', head: true })
          .eq('follower_id', user.id),

        currentUserId
          ? supabase
              .from('subscriptions')
              .select('*')
              .eq('subscriber_id', currentUserId)
              .eq('creator_id', user.id)
              .eq('status', 'active')
              .maybeSingle()
          : Promise.resolve({ data: null }),
      ])

    return NextResponse.json({
      user,
      settings: settingsResult.data ?? null,
      subscribersCount: subscribersResult.count ?? 0,
      postsCount: postsResult.count ?? 0,
      followersCount: followersResult.count ?? 0,
      followingCount: followingResult.count ?? 0,
      isSubscribed: !!subscriptionResult.data,
    })
  } catch (error: unknown) {
    console.error('Error fetching creator:', error)
    const msg = error instanceof Error ? error.message : 'Failed to fetch creator'
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}

// PATCH /api/creators/[id] — upsert creator settings (become a creator, update pricing)
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const session = await getSession()

    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Resolve user
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
    const userQuery = isUuid
      ? supabase.from('users').select('id').eq('id', id).single()
      : supabase.from('users').select('id').eq('wallet_address', id).single()

    const { data: user, error: userError } = await userQuery

    if (userError || !user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    if (user.id !== session.userId) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const body = await request.json() as {
      monthly_price_apt?: number
      banner_url?: string
      tagline?: string
    }

    // Promote to creator role
    await supabase.from('users').update({ role: 'creator' }).eq('id', user.id)

    // Upsert creator settings
    const { data: settings, error: settingsError } = await supabase
      .from('creator_settings')
      .upsert(
        {
          user_id: user.id,
          monthly_price_apt: body.monthly_price_apt ?? 0,
          banner_url: body.banner_url,
          tagline: body.tagline,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id' }
      )
      .select()
      .single()

    if (settingsError) {
      console.error('Error upserting creator settings:', settingsError)
      return NextResponse.json({ error: settingsError.message }, { status: 500 })
    }

    return NextResponse.json({ settings })
  } catch (error: unknown) {
    console.error('Error updating creator settings:', error)
    const msg = error instanceof Error ? error.message : 'Failed to update creator settings'
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}

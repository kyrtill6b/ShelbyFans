import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/core/supabase'
import { getCurrentUser } from '@/lib/features/auth'
import type { Conversation, User } from '@/types'

// GET /api/conversations — list current user's conversations with latest message + unread count
export async function GET() {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const supabase = createServerClient()

    // Fetch all conversations where user is participant_a or participant_b
    const { data: convRows, error: convError } = await supabase
      .from('conversations')
      .select('*')
      .or(`participant_a.eq.${user.id},participant_b.eq.${user.id}`)
      .order('last_message_at', { ascending: false, nullsFirst: false })

    if (convError) {
      console.error('Error fetching conversations:', convError)
      return NextResponse.json({ conversations: [] })
    }

    if (!convRows || convRows.length === 0) {
      return NextResponse.json({ conversations: [] })
    }

    // Collect other user IDs
    const otherUserIds = convRows.map((c) =>
      c.participant_a === user.id ? c.participant_b : c.participant_a
    )
    const convIds = convRows.map((c) => c.id)

    // Fetch other users, last messages, and unread counts in parallel
    const [usersResult, lastMsgsResult, unreadResult] = await Promise.all([
      supabase
        .from('users')
        .select('id, wallet_address, username, display_name, avatar_url, role, created_at, updated_at')
        .in('id', otherUserIds),
      // Latest message per conversation
      supabase
        .from('messages')
        .select('conversation_id, content, created_at')
        .in('conversation_id', convIds)
        .order('created_at', { ascending: false }),
      // Unread count: messages NOT sent by current user that are unread
      supabase
        .from('messages')
        .select('conversation_id')
        .in('conversation_id', convIds)
        .neq('sender_id', user.id)
        .eq('is_read', false),
    ])

    const userMap = new Map<string, User>()
    for (const u of usersResult.data ?? []) {
      userMap.set(u.id, u as User)
    }

    // First message per conversation (already ordered by created_at desc)
    const lastMsgMap = new Map<string, string>()
    for (const m of lastMsgsResult.data ?? []) {
      if (!lastMsgMap.has(m.conversation_id)) {
        lastMsgMap.set(m.conversation_id, m.content)
      }
    }

    const unreadMap = new Map<string, number>()
    for (const m of unreadResult.data ?? []) {
      unreadMap.set(m.conversation_id, (unreadMap.get(m.conversation_id) ?? 0) + 1)
    }

    const conversations: Conversation[] = convRows.map((c) => {
      const otherId = c.participant_a === user.id ? c.participant_b : c.participant_a
      return {
        id: c.id,
        participant_a: c.participant_a,
        participant_b: c.participant_b,
        last_message_at: c.last_message_at,
        created_at: c.created_at,
        other_user: userMap.get(otherId),
        last_message: lastMsgMap.get(c.id),
        unread_count: unreadMap.get(c.id) ?? 0,
      }
    })

    return NextResponse.json({ conversations })
  } catch (error: unknown) {
    console.error('Error fetching conversations:', error)
    return NextResponse.json({ conversations: [] })
  }
}

// POST /api/conversations — create or get existing conversation with another user
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { recipientId } = body as { recipientId: string }

    if (!recipientId || recipientId === user.id) {
      return NextResponse.json({ error: 'Invalid recipientId' }, { status: 400 })
    }

    const supabase = createServerClient()

    // Enforce participant_a < participant_b ordering (UUID string comparison)
    const participantA = user.id < recipientId ? user.id : recipientId
    const participantB = user.id < recipientId ? recipientId : user.id

    // Upsert conversation (ON CONFLICT DO NOTHING, then select)
    const { error: upsertError } = await supabase
      .from('conversations')
      .upsert(
        { participant_a: participantA, participant_b: participantB },
        { onConflict: 'participant_a,participant_b', ignoreDuplicates: true }
      )

    if (upsertError) throw upsertError

    const { data: conv, error: selectError } = await supabase
      .from('conversations')
      .select('*')
      .eq('participant_a', participantA)
      .eq('participant_b', participantB)
      .single()

    if (selectError || !conv) throw selectError ?? new Error('Conversation not found')

    return NextResponse.json({ conversation: conv })
  } catch (error: unknown) {
    console.error('Error creating conversation:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to create conversation' },
      { status: 500 }
    )
  }
}

import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/core/supabase'
import { getCurrentUser } from '@/lib/features/auth'
import type { Message, User } from '@/types'

// GET /api/conversations/[id] — get messages in a conversation
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id: conversationId } = await params
    const supabase = createServerClient()

    // Verify user is a participant
    const { data: conv, error: convError } = await supabase
      .from('conversations')
      .select('id, participant_a, participant_b')
      .eq('id', conversationId)
      .single()

    if (convError || !conv) {
      return NextResponse.json({ error: 'Conversation not found' }, { status: 404 })
    }

    if (conv.participant_a !== user.id && conv.participant_b !== user.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    // Fetch messages ordered chronologically
    const { data: messages, error: msgError } = await supabase
      .from('messages')
      .select('*')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: true })

    if (msgError) {
      console.error('Error fetching messages:', msgError)
      return NextResponse.json({ messages: [] })
    }

    // Fetch sender profiles
    const senderIds = [...new Set((messages ?? []).map((m) => m.sender_id))]
    const { data: senders } = await supabase
      .from('users')
      .select('id, wallet_address, username, display_name, avatar_url, role, created_at, updated_at')
      .in('id', senderIds)

    const senderMap = new Map<string, User>()
    for (const s of senders ?? []) {
      senderMap.set(s.id, s as User)
    }

    const enriched: Message[] = (messages ?? []).map((m) => ({
      ...m,
      sender: senderMap.get(m.sender_id),
    }))

    // Mark incoming messages as read (fire-and-forget)
    const unreadIds = (messages ?? [])
      .filter((m) => m.sender_id !== user.id && !m.is_read)
      .map((m) => m.id)

    if (unreadIds.length > 0) {
      void supabase
        .from('messages')
        .update({ is_read: true })
        .in('id', unreadIds)
    }

    return NextResponse.json({ messages: enriched })
  } catch (error: unknown) {
    console.error('Error fetching messages:', error)
    return NextResponse.json({ messages: [] })
  }
}

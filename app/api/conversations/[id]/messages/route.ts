import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/core/supabase'
import { getCurrentUser } from '@/lib/features/auth'
import { normalizeText } from '@/lib/core/utils'

// POST /api/conversations/[id]/messages — send a message
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id: conversationId } = await params
    const body = await request.json()
    const content = typeof body.content === 'string' ? normalizeText(body.content.trim()) : ''

    if (!content) {
      return NextResponse.json({ error: 'Message content is required' }, { status: 400 })
    }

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

    const now = new Date().toISOString()

    // Insert message and update conversation.last_message_at in parallel
    const [msgResult] = await Promise.all([
      supabase
        .from('messages')
        .insert({ conversation_id: conversationId, sender_id: user.id, content })
        .select()
        .single(),
      supabase
        .from('conversations')
        .update({ last_message_at: now })
        .eq('id', conversationId),
    ])

    if (msgResult.error) throw msgResult.error

    return NextResponse.json({ message: msgResult.data })
  } catch (error: unknown) {
    console.error('Error sending message:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to send message' },
      { status: 500 }
    )
  }
}

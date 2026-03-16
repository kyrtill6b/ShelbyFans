import { createServerClient } from '@/lib/core/supabase'

type NotificationType = 'like' | 'comment' | 'follow'

interface CreateNotificationParams {
  recipientId: string
  actorId: string
  type: NotificationType
  postId?: string
}

/**
 * Fire-and-forget notification creation.
 * Never throws — errors are only logged so callers aren't affected.
 */
export async function createNotification({
  recipientId,
  actorId,
  type,
  postId,
}: CreateNotificationParams): Promise<void> {
  // Don't notify people about their own actions
  if (recipientId === actorId) return

  try {
    const supabase = createServerClient()
    await supabase.from('notifications').insert({
      recipient_id: recipientId,
      actor_id: actorId,
      type,
      post_id: postId ?? null,
    })
  } catch (err) {
    console.error('Failed to create notification:', err)
  }
}

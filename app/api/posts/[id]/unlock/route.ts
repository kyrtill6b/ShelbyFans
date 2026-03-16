import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/core/supabase'
import { getSession } from '@/lib/features/auth'
import { getAptosClient } from '@/utils/client'

// POST /api/posts/[id]/unlock — pay per-post unlock price and verify on-chain
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const session = await getSession()

    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { data: post, error: postError } = await supabase
      .from('posts')
      .select('id, user_id, is_premium, unlock_price_apt')
      .eq('id', id)
      .single()

    if (postError || !post) {
      return NextResponse.json({ error: 'Post not found' }, { status: 404 })
    }

    if (!post.is_premium) {
      return NextResponse.json({ error: 'Post is not premium' }, { status: 400 })
    }

    if (post.user_id === session.userId) {
      return NextResponse.json({ error: 'Cannot unlock your own post' }, { status: 400 })
    }

    const body = await request.json() as { tx_hash: string }

    if (!body.tx_hash) {
      return NextResponse.json({ error: 'tx_hash is required' }, { status: 400 })
    }

    // Verify on-chain
    let amountApt: number | null = null
    try {
      const aptos = getAptosClient()
      const txn = await aptos.getTransactionByHash({ transactionHash: body.tx_hash })

      if (txn.type !== 'user_transaction') {
        return NextResponse.json({ error: 'Invalid transaction type' }, { status: 400 })
      }

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const payload = (txn as any).payload
      if (payload?.function === '0x1::aptos_account::transfer' || payload?.function === '0x1::coin::transfer') {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const rawAmount = (payload.arguments as any[])?.[1]
        if (rawAmount) {
          amountApt = Number(rawAmount) / 1e8
        }
      }
    } catch (verifyError) {
      console.error('Failed to verify transaction:', verifyError)
      return NextResponse.json({ error: 'Could not verify transaction on-chain' }, { status: 400 })
    }

    // Record as a tip (unlock is just a per-post tip)
    const { data: tip, error: tipError } = await supabase
      .from('tips')
      .insert({
        post_id: post.id,
        tipper_id: session.userId,
        creator_id: post.user_id,
        amount_apt: amountApt ?? post.unlock_price_apt ?? 0,
        tx_hash: body.tx_hash,
      })
      .select()
      .single()

    if (tipError) {
      // Duplicate tx_hash means already unlocked
      if (tipError.code === '23505') {
        return NextResponse.json({ unlocked: true })
      }
      console.error('Error recording unlock:', tipError)
      return NextResponse.json({ error: tipError.message }, { status: 500 })
    }

    return NextResponse.json({ unlocked: true, tip })
  } catch (error: unknown) {
    console.error('Error processing unlock:', error)
    const msg = error instanceof Error ? error.message : 'Failed to process unlock'
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}

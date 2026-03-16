import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/core/supabase'
import { getSession } from '@/lib/features/auth'
import { getAptosClient } from '@/utils/client'

// POST /api/tips — submit a tip on a post with on-chain tx proof
export async function POST(request: NextRequest) {
  try {
    const session = await getSession()

    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json() as {
      post_id: string
      tx_hash: string
      amount_apt: number
    }

    if (!body.post_id || !body.tx_hash || !body.amount_apt) {
      return NextResponse.json(
        { error: 'post_id, tx_hash, and amount_apt are required' },
        { status: 400 }
      )
    }

    // Fetch post to get creator_id
    const { data: post, error: postError } = await supabase
      .from('posts')
      .select('id, user_id')
      .eq('id', body.post_id)
      .single()

    if (postError || !post) {
      return NextResponse.json({ error: 'Post not found' }, { status: 404 })
    }

    if (post.user_id === session.userId) {
      return NextResponse.json({ error: 'Cannot tip your own post' }, { status: 400 })
    }

    // Verify on-chain
    try {
      const aptos = getAptosClient()
      const txn = await aptos.getTransactionByHash({ transactionHash: body.tx_hash })
      if (txn.type !== 'user_transaction') {
        return NextResponse.json({ error: 'Invalid transaction type' }, { status: 400 })
      }
    } catch (verifyError) {
      console.error('Failed to verify tip transaction:', verifyError)
      return NextResponse.json({ error: 'Could not verify transaction on-chain' }, { status: 400 })
    }

    const { data: tip, error: tipError } = await supabase
      .from('tips')
      .insert({
        post_id: post.id,
        tipper_id: session.userId,
        creator_id: post.user_id,
        amount_apt: body.amount_apt,
        tx_hash: body.tx_hash,
      })
      .select()
      .single()

    if (tipError) {
      if (tipError.code === '23505') {
        return NextResponse.json({ error: 'Transaction already used' }, { status: 409 })
      }
      console.error('Error recording tip:', tipError)
      return NextResponse.json({ error: tipError.message }, { status: 500 })
    }

    return NextResponse.json({ tip })
  } catch (error: unknown) {
    console.error('Error processing tip:', error)
    const msg = error instanceof Error ? error.message : 'Failed to process tip'
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}

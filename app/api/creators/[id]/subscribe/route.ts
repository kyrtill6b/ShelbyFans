import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/core/supabase'
import { getSession } from '@/lib/features/auth'
import { getAptosClient } from '@/utils/client'

// POST /api/creators/[id]/subscribe — verify on-chain APT payment and create subscription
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

    const subscriberId = session.userId

    // Resolve creator by UUID or wallet address
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
    const { data: creator, error: creatorError } = isUuid
      ? await supabase.from('users').select('id, role').eq('id', id).single()
      : await supabase.from('users').select('id, role').eq('wallet_address', id).single()

    if (creatorError || !creator) {
      return NextResponse.json({ error: 'Creator not found' }, { status: 404 })
    }

    if (subscriberId === creator.id) {
      return NextResponse.json({ error: 'Cannot subscribe to yourself' }, { status: 400 })
    }

    const body = await request.json() as { tx_hash: string }

    if (!body.tx_hash) {
      return NextResponse.json({ error: 'tx_hash is required' }, { status: 400 })
    }

    // Verify transaction on-chain
    let amountApt: number | null = null
    try {
      const aptos = getAptosClient()
      const txn = await aptos.getTransactionByHash({ transactionHash: body.tx_hash })

      // Validate it's a committed transaction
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
      console.error('Failed to verify transaction on-chain:', verifyError)
      return NextResponse.json({ error: 'Could not verify transaction on-chain' }, { status: 400 })
    }

    // 30-day subscription
    const now = new Date()
    const expiresAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000)

    // Upsert subscription (renew if existing)
    const { data: subscription, error: subError } = await supabase
      .from('subscriptions')
      .upsert(
        {
          subscriber_id: subscriberId,
          creator_id: creator.id,
          status: 'active',
          started_at: now.toISOString(),
          expires_at: expiresAt.toISOString(),
          tx_hash: body.tx_hash,
          amount_apt: amountApt,
          updated_at: now.toISOString(),
        },
        { onConflict: 'subscriber_id,creator_id' }
      )
      .select()
      .single()

    if (subError) {
      console.error('Error creating subscription:', subError)
      return NextResponse.json({ error: subError.message }, { status: 500 })
    }

    return NextResponse.json({ subscription })
  } catch (error: unknown) {
    console.error('Error processing subscription:', error)
    const msg = error instanceof Error ? error.message : 'Failed to process subscription'
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}

// GET /api/creators/[id]/subscribe — check subscription status
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const session = await getSession()

    if (!session) {
      return NextResponse.json({ isSubscribed: false })
    }

    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
    const { data: creator } = isUuid
      ? await supabase.from('users').select('id').eq('id', id).single()
      : await supabase.from('users').select('id').eq('wallet_address', id).single()

    if (!creator) {
      return NextResponse.json({ isSubscribed: false })
    }

    const { data: subscription } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('subscriber_id', session.userId)
      .eq('creator_id', creator.id)
      .eq('status', 'active')
      .maybeSingle()

    return NextResponse.json({
      isSubscribed: !!subscription,
      subscription: subscription ?? null,
    })
  } catch (error: unknown) {
    console.error('Error checking subscription:', error)
    return NextResponse.json({ isSubscribed: false })
  }
}

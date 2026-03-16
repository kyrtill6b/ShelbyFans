/**
 * Integration tests for core monetization flows.
 *
 * Covers:
 *   - Auth login (POST /api/auth/login)
 *   - Posts feed  (GET  /api/posts)
 *   - Subscribe   (POST /api/creators/[id]/subscribe)
 *   - Tips        (POST /api/tips)
 *   - Creator profile (GET /api/creators/[id])
 *   - Dashboard stats (GET /api/dashboard/stats)
 *
 * Run with: bun test tests/monetization.test.ts
 */

import { describe, test, expect, mock, beforeAll } from 'bun:test'
import { NextRequest } from 'next/server'

// ── Shared test constants ─────────────────────────────────────────────────────
const CREATOR_ID    = '11111111-1111-1111-1111-111111111111'
const SUBSCRIBER_ID = '22222222-2222-2222-2222-222222222222'
const POST_ID       = '33333333-3333-3333-3333-333333333333'
const WALLET        = '0xabcdef1234567890abcdef1234567890abcdef12'

// ── Mutable session (set per-test) ────────────────────────────────────────────
let _session: Record<string, unknown> | null = null

mock.module('@/lib/features/auth', () => ({
  getSession: async () => _session,
}))

// ── Supabase mock ─────────────────────────────────────────────────────────────
// Per-table response map; set before each test that needs DB data.
const _tableResults: Record<string, { data: unknown; error: unknown; count?: number | null }> = {}

function buildChain(result: { data: unknown; error: unknown; count?: number | null }) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const c: any = {}
  for (const m of ['select', 'insert', 'update', 'upsert', 'eq', 'neq', 'in', 'order', 'limit', 'lt']) {
    c[m] = () => c
  }
  c.single      = () => Promise.resolve(result)
  c.maybeSingle = () => Promise.resolve(result)
  // Thenable so `await query` works for count-only queries
  c.then = (resolve: (v: unknown) => unknown, reject: (e: unknown) => unknown) =>
    Promise.resolve(result).then(resolve, reject)
  return c
}

const _mockSupabase = {
  from: (table: string) => buildChain(_tableResults[table] ?? { data: null, error: null, count: 0 }),
}

mock.module('@/lib/core/supabase', () => ({
  supabase: _mockSupabase,
  createServerClient: () => _mockSupabase,
}))

// ── Aptos client mock ─────────────────────────────────────────────────────────
// Default: a valid committed user_transaction.
let _txnResult: unknown = {
  type: 'user_transaction',
  payload: {
    function: '0x1::aptos_account::transfer',
    arguments: ['0xrecipient', '100000000'],
  },
}

mock.module('@/utils/client', () => ({
  getAptosClient: () => ({
    getTransactionByHash: async () => _txnResult,
  }),
  getShelbyClient: () => ({}),
}))

// ── Route handler references (populated in beforeAll) ─────────────────────────
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let loginPOST: any, postsGET: any, subscribePOST: any, tipsPOST: any, creatorGET: any, dashboardGET: any

beforeAll(async () => {
  ;({ POST: loginPOST }    = await import('../app/api/auth/login/route'))
  ;({ GET:  postsGET }     = await import('../app/api/posts/route'))
  ;({ POST: subscribePOST } = await import('../app/api/creators/[id]/subscribe/route'))
  ;({ POST: tipsPOST }     = await import('../app/api/tips/route'))
  ;({ GET:  creatorGET }   = await import('../app/api/creators/[id]/route'))
  ;({ GET:  dashboardGET } = await import('../app/api/dashboard/stats/route'))
})

// ── Request helper ─────────────────────────────────────────────────────────────
function makeReq(method: string, path: string, body?: unknown): NextRequest {
  return new NextRequest(`http://localhost:3000${path}`, {
    method,
    ...(body !== undefined
      ? { body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' } }
      : {}),
  })
}

// ─────────────────────────────────────────────────────────────────────────────
// Auth: POST /api/auth/login
// ─────────────────────────────────────────────────────────────────────────────
describe('Auth login — POST /api/auth/login', () => {
  test('returns 400 when walletAddress is absent', async () => {
    const res = await loginPOST(makeReq('POST', '/api/auth/login', {}))
    expect(res.status).toBe(400)
    const json = await res.json()
    expect(json.error).toBeTruthy()
  })

  test('returns 503 when Supabase env vars contain placeholder values', async () => {
    const savedUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const savedKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://xxxxxproject.supabase.co'
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'xxxxxanonkey'

    const res = await loginPOST(makeReq('POST', '/api/auth/login', { walletAddress: WALLET }))
    expect(res.status).toBe(503)

    process.env.NEXT_PUBLIC_SUPABASE_URL = savedUrl
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = savedKey
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// Posts feed — GET /api/posts
// ─────────────────────────────────────────────────────────────────────────────
describe('Posts feed — GET /api/posts', () => {
  test('returns a posts array (unauthenticated)', async () => {
    _session = null

    const mockPost = {
      id: POST_ID,
      user_id: CREATOR_ID,
      is_premium: false,
      shelby_file_url: 'https://mock.shelby/post.jpg',
      shelby_file_id: 'file-1',
      file_type: 'image',
      caption: 'hello',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      user: { id: CREATOR_ID, wallet_address: WALLET, username: 'creator', display_name: 'Creator', avatar_url: null, role: 'creator' },
    }

    _tableResults['posts']         = { data: [mockPost], error: null }
    _tableResults['likes']         = { data: [], error: null }
    _tableResults['comments']      = { data: [], error: null }
    _tableResults['tips']          = { data: [], error: null }
    _tableResults['subscriptions'] = { data: [], error: null }
    _tableResults['users']         = { data: { id: CREATOR_ID }, error: null }

    // Ensure env looks valid so the route doesn't bail out at config check
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://valid.supabase.co'
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'valid-anon-key'

    const res = await postsGET(makeReq('GET', '/api/posts'))
    expect(res.status).toBeDefined()
    const json = await res.json()
    // Route always returns a top-level `posts` key (may be [] on error fallback)
    expect(Array.isArray(json.posts)).toBe(true)
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// Subscribe — POST /api/creators/[id]/subscribe
// ─────────────────────────────────────────────────────────────────────────────
describe('Subscribe — POST /api/creators/[id]/subscribe', () => {
  test('returns 401 when not authenticated', async () => {
    _session = null

    const res = await subscribePOST(
      makeReq('POST', `/api/creators/${CREATOR_ID}/subscribe`, { tx_hash: '0xhash' }),
      { params: Promise.resolve({ id: CREATOR_ID }) },
    )
    expect(res.status).toBe(401)
    const json = await res.json()
    expect(json.error).toBe('Unauthorized')
  })

  test('returns 400 when tx_hash is missing', async () => {
    _session = {
      walletAddress: WALLET,
      userId: SUBSCRIBER_ID,
      authenticated: true,
      expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000,
    }
    _tableResults['users'] = { data: { id: CREATOR_ID, role: 'creator' }, error: null }

    const res = await subscribePOST(
      makeReq('POST', `/api/creators/${CREATOR_ID}/subscribe`, {}),
      { params: Promise.resolve({ id: CREATOR_ID }) },
    )
    expect(res.status).toBe(400)
    const json = await res.json()
    expect(json.error).toContain('tx_hash')
  })

  test('returns 400 when subscriber tries to subscribe to themselves', async () => {
    _session = {
      walletAddress: WALLET,
      userId: CREATOR_ID, // same as target
      authenticated: true,
      expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000,
    }
    _tableResults['users'] = { data: { id: CREATOR_ID, role: 'creator' }, error: null }

    const res = await subscribePOST(
      makeReq('POST', `/api/creators/${CREATOR_ID}/subscribe`, { tx_hash: '0xhash' }),
      { params: Promise.resolve({ id: CREATOR_ID }) },
    )
    expect(res.status).toBe(400)
    const json = await res.json()
    expect(json.error).toMatch(/yourself/i)
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// Tips — POST /api/tips
// ─────────────────────────────────────────────────────────────────────────────
describe('Tips — POST /api/tips', () => {
  test('returns 401 when not authenticated', async () => {
    _session = null

    const res = await tipsPOST(makeReq('POST', '/api/tips', { post_id: POST_ID, tx_hash: '0xhash', amount_apt: 1 }))
    expect(res.status).toBe(401)
    const json = await res.json()
    expect(json.error).toBe('Unauthorized')
  })

  test('returns 400 when required fields are missing', async () => {
    _session = {
      walletAddress: WALLET,
      userId: SUBSCRIBER_ID,
      authenticated: true,
      expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000,
    }

    // Body missing tx_hash and amount_apt
    const res = await tipsPOST(makeReq('POST', '/api/tips', { post_id: POST_ID }))
    expect(res.status).toBe(400)
    const json = await res.json()
    expect(json.error).toBeTruthy()
  })

  test('returns 400 when tipping own post', async () => {
    _session = {
      walletAddress: WALLET,
      userId: CREATOR_ID, // same as post owner
      authenticated: true,
      expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000,
    }
    _tableResults['posts'] = { data: { id: POST_ID, user_id: CREATOR_ID }, error: null }

    const res = await tipsPOST(
      makeReq('POST', '/api/tips', { post_id: POST_ID, tx_hash: '0xhash', amount_apt: 1 }),
    )
    expect(res.status).toBe(400)
    const json = await res.json()
    expect(json.error).toMatch(/own post/i)
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// Creator profile — GET /api/creators/[id]
// ─────────────────────────────────────────────────────────────────────────────
describe('Creator profile — GET /api/creators/[id]', () => {
  test('returns 404 for an unknown creator', async () => {
    _session = null
    // Simulate "no rows found" from Supabase
    _tableResults['users'] = { data: null, error: { code: 'PGRST116', message: 'No rows returned' } }

    const res = await creatorGET(
      makeReq('GET', '/api/creators/unknown-id'),
      { params: Promise.resolve({ id: 'unknown-id' }) },
    )
    expect(res.status).toBe(404)
    const json = await res.json()
    expect(json.error).toBeTruthy()
  })

  test('returns creator profile data for a valid UUID', async () => {
    _session = null
    _tableResults['users']         = { data: { id: CREATOR_ID, wallet_address: WALLET, username: 'creator', role: 'creator' }, error: null }
    _tableResults['creator_settings'] = { data: { user_id: CREATOR_ID, monthly_price_apt: 5 }, error: null }
    _tableResults['subscriptions'] = { data: [], error: null, count: 3 }
    _tableResults['posts']         = { data: [], error: null, count: 10 }
    _tableResults['follows']       = { data: [], error: null, count: 0 }

    const res = await creatorGET(
      makeReq('GET', `/api/creators/${CREATOR_ID}`),
      { params: Promise.resolve({ id: CREATOR_ID }) },
    )
    expect(res.status).toBe(200)
    const json = await res.json()
    expect(json.user).toBeDefined()
    expect(json.user.id).toBe(CREATOR_ID)
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// Dashboard stats — GET /api/dashboard/stats
// ─────────────────────────────────────────────────────────────────────────────
describe('Dashboard stats — GET /api/dashboard/stats', () => {
  test('returns 401 when not authenticated', async () => {
    _session = null

    const res = await dashboardGET()
    expect(res.status).toBe(401)
    const json = await res.json()
    expect(json.error).toBe('Unauthorized')
  })

  test('returns stats object when authenticated as a creator', async () => {
    _session = {
      walletAddress: WALLET,
      userId: CREATOR_ID,
      authenticated: true,
      expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000,
    }
    _tableResults['subscriptions'] = { data: [{ id: 'sub-1', amount_apt: 5, started_at: new Date().toISOString(), expires_at: new Date().toISOString(), subscriber: { id: SUBSCRIBER_ID, username: 'sub', wallet_address: WALLET, display_name: 'Sub', avatar_url: null } }], error: null, count: 1 }
    _tableResults['posts']         = { data: [{ id: POST_ID }], error: null, count: 2 }
    _tableResults['likes']         = { data: [], error: null, count: 5 }
    _tableResults['tips']          = { data: [{ amount_apt: 2 }], error: null }

    const res = await dashboardGET()
    expect(res.status).toBe(200)
    const json = await res.json()
    expect(typeof json.totalEarningsApt).toBe('number')
    expect(typeof json.subscribersCount).toBe('number')
    expect(typeof json.totalPosts).toBe('number')
    expect(Array.isArray(json.recentSubscribers)).toBe(true)
  })
})

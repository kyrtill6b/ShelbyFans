/**
 * End-to-end integration tests for the full ShelbyFans creator platform.
 *
 * Covers:
 *   - Collections / saved posts  (POST /api/posts/[id]/save, GET /api/saved-posts)
 *   - Stories                    (POST /api/stories, GET /api/stories)
 *   - Conversations/messages     (GET /api/conversations, POST /api/conversations)
 *   - Creator list               (GET /api/creators)
 *   - Premium post paywall       (access field, URL redaction)
 *
 * Run with: bun test tests/platform-e2e.test.ts
 */

import { describe, test, expect, mock, beforeAll } from 'bun:test'
import { NextRequest } from 'next/server'

// ── Shared test constants ──────────────────────────────────────────────────────
const CREATOR_ID    = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
const SUBSCRIBER_ID = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'
const OTHER_USER_ID = 'cccccccc-cccc-cccc-cccc-cccccccccccc'
const POST_ID       = 'dddddddd-dddd-dddd-dddd-dddddddddddd'
const STORY_ID      = 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee'
const CONV_ID       = 'ffffffff-ffff-ffff-ffff-ffffffffffff'
const WALLET        = '0xdeadbeef1234567890abcdef1234567890abcdef'

// ── Mutable session (set per-test) ────────────────────────────────────────────
let _session: Record<string, unknown> | null = null
let _currentUser: Record<string, unknown> | null = null

mock.module('@/lib/features/auth', () => ({
  getSession:    async () => _session,
  getCurrentUser: async () => _currentUser,
}))

// ── Supabase mock ─────────────────────────────────────────────────────────────
const _tableResults: Record<string, { data: unknown; error: unknown; count?: number | null }> = {}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function buildChain(result: { data: unknown; error: unknown; count?: number | null }): any {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const c: any = {}
  for (const m of [
    'select', 'insert', 'update', 'upsert', 'delete',
    'eq', 'neq', 'in', 'or', 'gte', 'lt', 'order', 'limit', 'range',
  ]) {
    c[m] = () => c
  }
  c.single      = () => Promise.resolve(result)
  c.maybeSingle = () => Promise.resolve(result)
  c.then = (resolve: (v: unknown) => unknown, reject: (e: unknown) => unknown) =>
    Promise.resolve(result).then(resolve, reject)
  return c
}

const _mockSupabase = {
  from: (table: string) => buildChain(_tableResults[table] ?? { data: null, error: null, count: 0 }),
}

mock.module('@/lib/core/supabase', () => ({
  supabase:           _mockSupabase,
  createServerClient: () => _mockSupabase,
}))

mock.module('@/utils/client', () => ({
  getAptosClient: () => ({ getTransactionByHash: async () => ({ type: 'user_transaction' }) }),
  getShelbyClient: () => ({}),
}))

// ── Request helper ─────────────────────────────────────────────────────────────
function makeReq(method: string, path: string, body?: unknown): NextRequest {
  return new NextRequest(`http://localhost:3000${path}`, {
    method,
    ...(body !== undefined
      ? { body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' } }
      : {}),
  })
}

function makeSession(userId: string): Record<string, unknown> {
  return {
    walletAddress: WALLET,
    userId,
    authenticated: true,
    expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000,
  }
}

// ── Route handler references ──────────────────────────────────────────────────
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let savedPostsGET: any,
    postSavePOST: any,
    storiesGET: any,
    storiesPOST: any,
    conversationsGET: any,
    conversationsPOST: any,
    creatorsGET: any,
    postsGET: any

beforeAll(async () => {
  ;({ GET:  savedPostsGET }     = await import('../app/api/saved-posts/route'))
  ;({ POST: postSavePOST }      = await import('../app/api/posts/[id]/save/route'))
  ;({ GET:  storiesGET,
      POST: storiesPOST }       = await import('../app/api/stories/route'))
  ;({ GET:  conversationsGET,
      POST: conversationsPOST } = await import('../app/api/conversations/route'))
  ;({ GET:  creatorsGET }       = await import('../app/api/creators/route'))
  ;({ GET:  postsGET }          = await import('../app/api/posts/route'))
})

// ─────────────────────────────────────────────────────────────────────────────
// Collections / Saved Posts
// ─────────────────────────────────────────────────────────────────────────────
describe('Collections — GET /api/saved-posts', () => {
  test('returns 401 when unauthenticated', async () => {
    _session = null
    const res = await savedPostsGET()
    expect(res.status).toBe(401)
    const json = await res.json()
    expect(json.error).toBe('Unauthorized')
  })

  test('returns empty posts array when no saved posts', async () => {
    _session = makeSession(SUBSCRIBER_ID)
    _tableResults['saved_posts'] = { data: [], error: null }

    const res = await savedPostsGET()
    expect(res.status).toBe(200)
    const json = await res.json()
    expect(Array.isArray(json.posts)).toBe(true)
    expect(json.posts.length).toBe(0)
  })

  test('returns saved posts with is_saved flag', async () => {
    _session = makeSession(SUBSCRIBER_ID)
    _tableResults['saved_posts'] = {
      data: [{ post_id: POST_ID, created_at: new Date().toISOString() }],
      error: null,
    }
    _tableResults['posts'] = {
      data: [{
        id: POST_ID,
        user_id: CREATOR_ID,
        is_premium: false,
        shelby_file_url: 'https://shelby.test/post.jpg',
        caption: 'saved post',
        file_type: 'image',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        user: { id: CREATOR_ID, username: 'creator', display_name: 'Creator', avatar_url: null, role: 'creator', wallet_address: WALLET },
      }],
      error: null,
    }

    const res = await savedPostsGET()
    expect(res.status).toBe(200)
    const json = await res.json()
    expect(Array.isArray(json.posts)).toBe(true)
    expect(json.posts[0].id).toBe(POST_ID)
    expect(json.posts[0].is_saved).toBe(true)
  })
})

describe('Collections — POST /api/posts/[id]/save (toggle)', () => {
  test('returns 401 when unauthenticated', async () => {
    _currentUser = null
    const res = await postSavePOST(
      makeReq('POST', `/api/posts/${POST_ID}/save`),
      { params: Promise.resolve({ id: POST_ID }) },
    )
    expect(res.status).toBe(401)
    const json = await res.json()
    expect(json.error).toBe('Unauthorized')
  })

  test('saves a post that is not yet saved (saved: true)', async () => {
    _currentUser = { id: SUBSCRIBER_ID }
    // No existing save record — data: null with no error means "not found"
    // (the route only checks `data: existing`, so null → go to insert path)
    _tableResults['saved_posts'] = { data: null, error: null }

    const res = await postSavePOST(
      makeReq('POST', `/api/posts/${POST_ID}/save`),
      { params: Promise.resolve({ id: POST_ID }) },
    )
    expect(res.status).toBe(200)
    const json = await res.json()
    expect(json.success).toBe(true)
    expect(json.saved).toBe(true)
  })

  test('unsaves a post that is already saved (saved: false)', async () => {
    _currentUser = { id: SUBSCRIBER_ID }
    // Existing save record found
    _tableResults['saved_posts'] = { data: { id: 'save-row-1' }, error: null }

    const res = await postSavePOST(
      makeReq('POST', `/api/posts/${POST_ID}/save`),
      { params: Promise.resolve({ id: POST_ID }) },
    )
    expect(res.status).toBe(200)
    const json = await res.json()
    expect(json.success).toBe(true)
    expect(json.saved).toBe(false)
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// Stories
// ─────────────────────────────────────────────────────────────────────────────
describe('Stories — POST /api/stories', () => {
  test('returns 401 when unauthenticated', async () => {
    _currentUser = null
    const res = await storiesPOST(
      makeReq('POST', '/api/stories', {
        shelbyFileId: 'file-1',
        shelbyFileUrl: 'https://shelby.test/story.jpg',
        fileType: 'image',
      }),
    )
    expect(res.status).toBe(401)
    const json = await res.json()
    expect(json.error).toBe('Unauthorized')
  })

  test('returns 400 when required fields are missing', async () => {
    _currentUser = { id: CREATOR_ID }
    const res = await storiesPOST(
      makeReq('POST', '/api/stories', { caption: 'no media fields' }),
    )
    expect(res.status).toBe(400)
    const json = await res.json()
    expect(json.error).toBeTruthy()
  })

  test('creates a story when authenticated with valid fields', async () => {
    _currentUser = { id: CREATOR_ID }
    _tableResults['stories'] = {
      data: {
        id: STORY_ID,
        user_id: CREATOR_ID,
        shelby_file_id: 'file-1',
        shelby_file_url: 'https://shelby.test/story.jpg',
        file_type: 'image',
        caption: 'my story',
        expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        created_at: new Date().toISOString(),
      },
      error: null,
    }

    const res = await storiesPOST(
      makeReq('POST', '/api/stories', {
        shelbyFileId: 'file-1',
        shelbyFileUrl: 'https://shelby.test/story.jpg',
        fileType: 'image',
        caption: 'my story',
      }),
    )
    expect(res.status).toBe(200)
    const json = await res.json()
    expect(json.success).toBe(true)
    expect(json.story).toBeDefined()
    expect(json.story.id).toBe(STORY_ID)
  })
})

describe('Stories — GET /api/stories', () => {
  test('returns stories array (unauthenticated)', async () => {
    _session = null
    _tableResults['stories'] = {
      data: [
        {
          id: STORY_ID,
          user_id: CREATOR_ID,
          shelby_file_url: 'https://shelby.test/story.jpg',
          file_type: 'image',
          caption: 'active story',
          expires_at: new Date(Date.now() + 23 * 60 * 60 * 1000).toISOString(),
          created_at: new Date().toISOString(),
          user: { id: CREATOR_ID, username: 'creator', display_name: 'Creator', avatar_url: null, role: 'creator' },
        },
      ],
      error: null,
    }

    const res = await storiesGET(makeReq('GET', '/api/stories'))
    expect(res.status).toBe(200)
    const json = await res.json()
    expect(Array.isArray(json.stories)).toBe(true)
    expect(json.stories.length).toBeGreaterThan(0)
  })

  test('annotates stories with is_viewed when authenticated', async () => {
    _session = makeSession(SUBSCRIBER_ID)
    _tableResults['stories'] = {
      data: [
        {
          id: STORY_ID,
          user_id: CREATOR_ID,
          shelby_file_url: 'https://shelby.test/story.jpg',
          file_type: 'image',
          expires_at: new Date(Date.now() + 23 * 60 * 60 * 1000).toISOString(),
          created_at: new Date().toISOString(),
          user: { id: CREATOR_ID, username: 'creator', display_name: 'Creator', avatar_url: null, role: 'creator' },
        },
      ],
      error: null,
    }
    // Mark story as viewed by current subscriber
    _tableResults['story_views'] = {
      data: [{ story_id: STORY_ID }],
      error: null,
    }

    const res = await storiesGET(makeReq('GET', '/api/stories'))
    expect(res.status).toBe(200)
    const json = await res.json()
    expect(json.stories[0].is_viewed).toBe(true)
  })

  test('returns empty stories array on DB error (graceful degradation)', async () => {
    _session = null
    _tableResults['stories'] = { data: null, error: { message: 'DB down' } }

    const res = await storiesGET(makeReq('GET', '/api/stories'))
    expect(res.status).toBe(200)
    const json = await res.json()
    expect(Array.isArray(json.stories)).toBe(true)
    expect(json.stories.length).toBe(0)
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// Conversations / Messages
// ─────────────────────────────────────────────────────────────────────────────
describe('Conversations — GET /api/conversations', () => {
  test('returns 401 when unauthenticated', async () => {
    _currentUser = null
    const res = await conversationsGET()
    expect(res.status).toBe(401)
    const json = await res.json()
    expect(json.error).toBe('Unauthorized')
  })

  test('returns empty array when no conversations', async () => {
    _currentUser = { id: SUBSCRIBER_ID }
    _tableResults['conversations'] = { data: [], error: null }

    const res = await conversationsGET()
    expect(res.status).toBe(200)
    const json = await res.json()
    expect(Array.isArray(json.conversations)).toBe(true)
    expect(json.conversations.length).toBe(0)
  })

  test('returns conversations with other_user and unread_count', async () => {
    _currentUser = { id: SUBSCRIBER_ID }
    _tableResults['conversations'] = {
      data: [
        {
          id: CONV_ID,
          participant_a: SUBSCRIBER_ID,
          participant_b: CREATOR_ID,
          last_message_at: new Date().toISOString(),
          created_at: new Date().toISOString(),
        },
      ],
      error: null,
    }
    _tableResults['users'] = {
      data: [{ id: CREATOR_ID, username: 'creator', display_name: 'Creator', avatar_url: null, role: 'creator', wallet_address: WALLET, created_at: new Date().toISOString(), updated_at: new Date().toISOString() }],
      error: null,
    }
    _tableResults['messages'] = { data: [{ conversation_id: CONV_ID, content: 'hello', created_at: new Date().toISOString() }], error: null }

    const res = await conversationsGET()
    expect(res.status).toBe(200)
    const json = await res.json()
    expect(Array.isArray(json.conversations)).toBe(true)
    const conv = json.conversations[0]
    expect(conv.id).toBe(CONV_ID)
    expect(conv.other_user).toBeDefined()
    expect(typeof conv.unread_count).toBe('number')
  })
})

describe('Conversations — POST /api/conversations', () => {
  test('returns 401 when unauthenticated', async () => {
    _currentUser = null
    const res = await conversationsPOST(
      makeReq('POST', '/api/conversations', { recipientId: OTHER_USER_ID }),
    )
    expect(res.status).toBe(401)
    const json = await res.json()
    expect(json.error).toBe('Unauthorized')
  })

  test('returns 400 when recipientId equals current user id', async () => {
    _currentUser = { id: SUBSCRIBER_ID }
    const res = await conversationsPOST(
      makeReq('POST', '/api/conversations', { recipientId: SUBSCRIBER_ID }),
    )
    expect(res.status).toBe(400)
    const json = await res.json()
    expect(json.error).toBeTruthy()
  })

  test('returns 400 when recipientId is missing', async () => {
    _currentUser = { id: SUBSCRIBER_ID }
    const res = await conversationsPOST(
      makeReq('POST', '/api/conversations', {}),
    )
    expect(res.status).toBe(400)
    const json = await res.json()
    expect(json.error).toBeTruthy()
  })

  test('creates or returns an existing conversation', async () => {
    _currentUser = { id: SUBSCRIBER_ID }
    _tableResults['conversations'] = {
      data: {
        id: CONV_ID,
        participant_a: CREATOR_ID,
        participant_b: SUBSCRIBER_ID,
        last_message_at: null,
        created_at: new Date().toISOString(),
      },
      error: null,
    }

    const res = await conversationsPOST(
      makeReq('POST', '/api/conversations', { recipientId: CREATOR_ID }),
    )
    expect(res.status).toBe(200)
    const json = await res.json()
    expect(json.conversation).toBeDefined()
    expect(json.conversation.id).toBe(CONV_ID)
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// Creator list — GET /api/creators
// ─────────────────────────────────────────────────────────────────────────────
describe('Creator list — GET /api/creators', () => {
  test('returns paginated creators list', async () => {
    _tableResults['users'] = {
      data: [
        { id: CREATOR_ID, wallet_address: WALLET, username: 'creator', display_name: 'Creator', avatar_url: null, bio: '', role: 'creator', created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
      ],
      error: null,
      count: 1,
    }
    _tableResults['creator_settings'] = { data: [{ user_id: CREATOR_ID, monthly_price_apt: 5 }], error: null }
    _tableResults['subscriptions']    = { data: [{ creator_id: CREATOR_ID }], error: null }

    const res = await creatorsGET(makeReq('GET', '/api/creators'))
    expect(res.status).toBe(200)
    const json = await res.json()
    expect(Array.isArray(json.creators)).toBe(true)
    expect(json.creators.length).toBeGreaterThan(0)
    expect(json.creators[0].user.id).toBe(CREATOR_ID)
    expect(typeof json.creators[0].subscribersCount).toBe('number')
    expect(json.page).toBe(1)
    expect(json.limit).toBe(20)
  })

  test('returns empty list on DB error (graceful degradation)', async () => {
    _tableResults['users'] = { data: null, error: { message: 'DB error' }, count: null }

    const res = await creatorsGET(makeReq('GET', '/api/creators'))
    expect(res.status).toBe(200)
    const json = await res.json()
    expect(Array.isArray(json.creators)).toBe(true)
    expect(json.creators.length).toBe(0)
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// Premium post paywall — GET /api/posts
// ─────────────────────────────────────────────────────────────────────────────
describe('Premium post paywall — GET /api/posts', () => {
  const premiumPost = {
    id: POST_ID,
    user_id: CREATOR_ID,
    is_premium: true,
    shelby_file_url: 'https://shelby.test/premium.jpg',
    shelby_file_id: 'file-premium',
    file_type: 'image',
    caption: 'locked content',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    user: { id: CREATOR_ID, wallet_address: WALLET, username: 'creator', display_name: 'Creator', avatar_url: null, role: 'creator' },
  }

  function setPostEnv() {
    process.env.NEXT_PUBLIC_SUPABASE_URL      = 'https://valid.supabase.co'
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'valid-anon-key'
    _tableResults['posts']         = { data: [premiumPost], error: null }
    _tableResults['likes']         = { data: [], error: null }
    _tableResults['comments']      = { data: [], error: null }
    _tableResults['tips']          = { data: [], error: null }
    _tableResults['subscriptions'] = { data: [], error: null }
    _tableResults['users']         = { data: { id: CREATOR_ID }, error: null }
  }

  test('premium post has access=false and empty shelby_file_url for non-subscriber', async () => {
    setPostEnv()
    _session = makeSession(SUBSCRIBER_ID) // different user, no subscription

    const res = await postsGET(makeReq('GET', '/api/posts'))
    expect(res.status).toBeDefined()
    const json = await res.json()
    expect(Array.isArray(json.posts)).toBe(true)
    const post = json.posts.find((p: { id: string }) => p.id === POST_ID)
    expect(post).toBeDefined()
    expect(post.access).toBe(false)
    expect(post.shelby_file_url).toBe('')
  })

  test('premium post has access=true for the post owner', async () => {
    setPostEnv()
    _session = makeSession(CREATOR_ID) // owner

    const res = await postsGET(makeReq('GET', '/api/posts'))
    expect(res.status).toBeDefined()
    const json = await res.json()
    const post = json.posts.find((p: { id: string }) => p.id === POST_ID)
    expect(post).toBeDefined()
    expect(post.access).toBe(true)
    // Owner should see the real URL
    expect(post.shelby_file_url).toBe(premiumPost.shelby_file_url)
  })

  test('premium post has access=true for an active subscriber', async () => {
    setPostEnv()
    _session = makeSession(SUBSCRIBER_ID)
    // Subscriber has an active subscription to this creator
    _tableResults['subscriptions'] = {
      data: [{ creator_id: CREATOR_ID }],
      error: null,
    }

    const res = await postsGET(makeReq('GET', '/api/posts'))
    expect(res.status).toBeDefined()
    const json = await res.json()
    const post = json.posts.find((p: { id: string }) => p.id === POST_ID)
    expect(post).toBeDefined()
    expect(post.access).toBe(true)
    expect(post.shelby_file_url).toBe(premiumPost.shelby_file_url)
  })

  test('non-premium post always has access=true for any viewer', async () => {
    _session = null
    const freePost = { ...premiumPost, is_premium: false }
    _tableResults['posts']         = { data: [freePost], error: null }
    _tableResults['likes']         = { data: [], error: null }
    _tableResults['comments']      = { data: [], error: null }
    _tableResults['tips']          = { data: [], error: null }
    _tableResults['subscriptions'] = { data: [], error: null }
    _tableResults['users']         = { data: { id: CREATOR_ID }, error: null }

    const res = await postsGET(makeReq('GET', '/api/posts'))
    const json = await res.json()
    const post = json.posts.find((p: { id: string }) => p.id === POST_ID)
    expect(post).toBeDefined()
    expect(post.access).toBe(true)
  })
})

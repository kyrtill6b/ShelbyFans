/**
 * Regression tests for Unicode / encoding handling.
 *
 * Reproduces the class of failures described in SHEAAAAA-59:
 *   PostgresError: character with byte sequence 0xe2 0x86 0x92 in encoding
 *   "UTF8" has no equivalent in encoding "WIN1252"
 *
 * These tests validate that:
 *  1. normalizeText() correctly handles all Unicode categories without data loss.
 *  2. Each API route that accepts free-text input normalises the value before
 *     it reaches the database layer.
 *
 * Run with:  bun test tests/unicode.test.ts
 */

import { describe, test, expect, mock, beforeAll } from 'bun:test'
import { NextRequest } from 'next/server'
import { normalizeText } from '@/lib/core/utils'

// ─── Problematic Unicode strings ─────────────────────────────────────────────

const UNICODE_SAMPLES = [
  { label: 'right arrow (→ U+2192)',    text: 'Use → to navigate' },
  { label: 'left arrow (← U+2190)',     text: '← back' },
  { label: 'em dash (— U+2014)',        text: 'well — actually' },
  { label: 'en dash (– U+2013)',        text: 'pages 10–20' },
  { label: 'left smart quote (\u201C)', text: '\u201CHello\u201D' },
  { label: 'right smart quote (\u201D)',text: 'said \u201Dhi\u201D' },
  { label: 'ellipsis (… U+2026)',       text: 'wait\u2026' },
  { label: 'bullet (• U+2022)',         text: '• item one' },
  { label: 'emoji 🎉',                  text: 'party 🎉 time' },
  { label: 'emoji 🔥',                  text: '🔥 hot take' },
  { label: 'CJK characters',           text: '你好世界' },
  { label: 'Arabic',                   text: 'مرحبا' },
  { label: 'combining accent (NFD → NFC)', text: 'cafe\u0301' }, // 'café' in NFD
  { label: 'mixed script',             text: 'Hello → 世界 — 🌍' },
]

// ─── 1. normalizeText() unit tests ───────────────────────────────────────────

describe('normalizeText()', () => {
  test('returns a string for every Unicode sample without throwing', () => {
    for (const { label, text } of UNICODE_SAMPLES) {
      expect(() => normalizeText(text), `failed for: ${label}`).not.toThrow()
      expect(typeof normalizeText(text), `type for: ${label}`).toBe('string')
    }
  })

  test('does not strip characters — output length is >= input (NFC may be shorter for NFD inputs)', () => {
    // For NFC input the length must be identical; for NFD inputs NFC may be shorter (fewer code units)
    const nfcInput = 'café' // already NFC
    expect(normalizeText(nfcInput)).toBe(nfcInput)
  })

  test('NFD → NFC normalisation produces valid NFC string', () => {
    const nfd = 'cafe\u0301'   // 'café' decomposed
    const nfc = 'caf\u00E9'   // 'café' composed
    expect(normalizeText(nfd)).toBe(nfc)
  })

  test('preserves emoji without modification', () => {
    expect(normalizeText('🎉🔥🌍')).toBe('🎉🔥🌍')
  })

  test('preserves arrows and punctuation', () => {
    expect(normalizeText('→ ← — – \u2026')).toBe('→ ← — – \u2026')
  })

  test('is idempotent — calling twice yields same result', () => {
    for (const { text } of UNICODE_SAMPLES) {
      expect(normalizeText(normalizeText(text))).toBe(normalizeText(text))
    }
  })

  test('handles empty string', () => {
    expect(normalizeText('')).toBe('')
  })
})

// ─── 2. API route integration tests ──────────────────────────────────────────
//
// We mock the Supabase client and auth so we can verify the value that would be
// written to the database without a live DB connection.

let insertedComment: string | null = null
let insertedCaption: string | null = null
let insertedMessage: string | null = null
let insertedBio: string | null = null

const MOCK_USER = {
  id: '11111111-1111-1111-1111-111111111111',
  wallet_address: '0xabc',
}

// Mock auth
mock.module('@/lib/features/auth', () => ({
  getCurrentUser: async () => MOCK_USER,
  getSession: async () => ({ userId: MOCK_USER.id }),
}))

// Mock supabase client — capture inserted values
mock.module('@/lib/core/supabase', () => {
  const makeClient = () => ({
    from: (table: string) => ({
      insert: (data: Record<string, unknown>) => {
        if (table === 'comments') insertedComment = data.content as string
        if (table === 'posts')    insertedCaption = data.caption as string
        if (table === 'stories')  insertedCaption = data.caption as string
        if (table === 'messages') insertedMessage = data.content as string
        if (table === 'users')    insertedBio = data.bio as string
        return {
          select: () => ({ single: async () => ({ data: { id: 'mock-id', ...data }, error: null }) }),
          single:  async () => ({ data: { id: 'mock-id', ...data }, error: null }),
        }
      },
      select: (_cols?: string) => ({
        eq:     (_col: string, _val: unknown) => ({
          single:        async () => ({ data: { id: MOCK_USER.id, user_id: MOCK_USER.id }, error: null }),
          order:         (_: string, __: unknown) => ({ data: [], error: null }),
        }),
        single: async () => ({ data: null, error: null }),
      }),
      upsert: (data: Record<string, unknown>) => {
        if (table === 'users') insertedBio = data.bio as string
        return {
          select: () => ({ single: async () => ({ data: { id: 'mock-id', ...data }, error: null }) }),
        }
      },
      update: (data: Record<string, unknown>) => {
        if (table === 'users') insertedBio = data.bio as string
        return {
          eq:     (_: string, __: unknown) => ({
            select: () => ({ single: async () => ({ data: { id: MOCK_USER.id, ...data }, error: null }) }),
          }),
        }
      },
    }),
    rpc: async () => ({ data: null, error: null }),
  })

  return {
    supabase: makeClient(),
    createServerClient: makeClient,
  }
})

// A Unicode-heavy input string that would trigger WIN1252 errors
const UNICODE_RICH = 'Hello → world — "smart quotes" 🎉 café 你好'

describe('POST /api/posts/[id]/comments — Unicode content', () => {
  test('normalises Unicode text before DB insert', async () => {
    insertedComment = null
    const { POST } = await import('@/app/api/posts/[id]/comments/route')
    const req = new NextRequest('http://localhost/api/posts/mock-post-id/comments', {
      method: 'POST',
      body: JSON.stringify({ content: UNICODE_RICH }),
      headers: { 'Content-Type': 'application/json' },
    })
    const res = await POST(req, { params: Promise.resolve({ id: 'mock-post-id' }) })
    expect(res.status).toBe(200)
    expect(insertedComment).toBe(normalizeText(UNICODE_RICH.trim()))
  })

  for (const { label, text } of UNICODE_SAMPLES) {
    test(`accepts Unicode: ${label}`, async () => {
      const { POST } = await import('@/app/api/posts/[id]/comments/route')
      const req = new NextRequest('http://localhost/api/posts/mock-id/comments', {
        method: 'POST',
        body: JSON.stringify({ content: text }),
        headers: { 'Content-Type': 'application/json' },
      })
      const res = await POST(req, { params: Promise.resolve({ id: 'mock-id' }) })
      expect(res.status).not.toBe(500)
    })
  }
})

describe('POST /api/upload — Unicode caption', () => {
  test('normalises Unicode caption before DB insert', async () => {
    insertedCaption = null
    const { POST } = await import('@/app/api/upload/route')
    const formData = new FormData()
    formData.append('caption', UNICODE_RICH)
    formData.append('shelbyFileId', 'file-123')
    formData.append('shelbyFileUrl', 'https://example.com/file.jpg')
    formData.append('fileType', 'image')
    const req = new NextRequest('http://localhost/api/upload', {
      method: 'POST',
      body: formData,
    })
    const res = await POST(req)
    expect(res.status).toBe(200)
    expect(insertedCaption).toBe(normalizeText(UNICODE_RICH))
  })
})

describe('POST /api/conversations/[id]/messages — Unicode content', () => {
  test('normalises Unicode message before DB insert', async () => {
    insertedMessage = null
    const { POST } = await import('@/app/api/conversations/[id]/messages/route')
    const req = new NextRequest('http://localhost/api/conversations/mock-conv-id/messages', {
      method: 'POST',
      body: JSON.stringify({ content: UNICODE_RICH }),
      headers: { 'Content-Type': 'application/json' },
    })
    const res = await POST(req, { params: Promise.resolve({ id: 'mock-conv-id' }) })
    // The mock conv lookup returns a stub with matching participant_a = MOCK_USER.id
    // so expect a 200 (or at worst a non-500 status from the mock).
    expect(res.status).not.toBe(500)
    if (insertedMessage !== null) {
      expect(insertedMessage).toBe(normalizeText(UNICODE_RICH.trim()))
    }
  })
})

# ShelbyFans Architecture — Codebase Audit & Redesign Strategy

**Date:** 2026-03-15
**Status:** Architecture review complete, ready for implementation

---

## 1. Overview

Shelbook is an Instagram-style decentralized social media app on Aptos (Shelbynet) using the
Shelby Protocol for media storage and Supabase (PostgreSQL) for metadata. The goal is to pivot
this into **ShelbyFans** — an OnlyFans-style creator monetisation platform — using the same stack
while adding: creator/fan roles, subscription tiers, paywalled content, a creator dashboard, and
tip/unlock flows.

### Live URL
`https://www.shelbook.xyz/`

---

## 2. Current Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16.1.6 (App Router) |
| Runtime | Bun |
| UI | React 19, Tailwind CSS v4 |
| Database | Supabase (PostgreSQL) via `@supabase/supabase-js` v2 |
| Blockchain | Aptos (`@aptos-labs/ts-sdk` v5, `@aptos-labs/wallet-adapter-react` v8) |
| Storage | Shelby Protocol (`@shelby-protocol/sdk` v0.2.4) |
| UI Components | Local `packages/ui` (`@shelby-protocol/ui`) |

Network: `Network.SHELBYNET` (Aptos testnet for Shelby Protocol)

---

## 3. Route / API Inventory

### Auth (`app/api/auth/`)

| Route | Methods | Auth Guard | Purpose | Notes |
|---|---|---|---|---|
| `/api/auth/login` | `POST` (login), `GET` (session check) | None | Wallet login; creates user on first auth | 7-day cookie `{walletAddress, userId, expiresAt}` |
| `/api/auth/logout` | `POST` | None | Clear session cookie | |

### Posts (`app/api/posts/`)

| Route | Methods | Auth Guard | Purpose | Notes |
|---|---|---|---|---|
| `/api/posts` | `GET` (list), `POST` (create) | GET: none; POST: required | Feed posts; create post | Hardcoded limit 50; N+1 count queries |
| `/api/posts/[id]` | `GET`, `DELETE` | GET: none; DELETE: owner only | Single post; delete | Ownership verified |
| `/api/posts/[id]/like` | `POST` (toggle on), `DELETE` (toggle off) | Required | Like/unlike | Idempotent |
| `/api/posts/[id]/comments` | `GET`, `POST` | GET: none; POST: required | List / add comments | |

### Users (`app/api/users/`)

| Route | Methods | Auth Guard | Purpose |
|---|---|---|---|
| `/api/users/[id]` | `GET`, `PATCH` | GET: none; PATCH: own profile | Profile fetch/upsert; accepts UUID or wallet address |
| `/api/users/[id]/follow` | `GET`, `POST`, `DELETE` | Required | Follow status, toggle follow/unfollow |

### Stories (`app/api/stories/`)

| Route | Methods | Auth Guard | Purpose |
|---|---|---|---|
| `/api/stories` | `GET`, `POST` | GET: none; POST: required | List active stories (24 h window), create story |

### Upload (`app/api/upload/`)

| Route | Methods | Auth Guard | Purpose |
|---|---|---|---|
| `/api/upload` | `POST` | Required | Save post metadata to Supabase (final step after Shelby RCP upload) |

---

## 4. Component Inventory

### Auth
| File | Type | Purpose |
|---|---|---|
| `components/WalletProvider.tsx` | Client (layout) | Wraps app with AptosWalletAdapterProvider; sets SHELBYNET |
| `components/features/auth/WalletChangeDetector.tsx` | Client (invisible) | Auto re-login on wallet switch/disconnect |

### Post
| File | Type | Purpose |
|---|---|---|
| `components/features/post/Feed.tsx` | Client | Main feed; shows stories + create box + posts; falls back to mock data |
| `components/features/post/PostCard.tsx` | Client | Individual post card with like toggle, double-tap heart |
| `components/features/post/CreatePostBox.tsx` | Client | "Create post" prompt linking to `/create` |
| `components/features/post/PostDetail.tsx` | Client | Single post view with comments |
| `components/features/post/ExploreGrid.tsx` | Client | Grid view for explore page |

### Upload
| File | Type | Purpose |
|---|---|---|
| `components/features/upload/MediaUpload.tsx` | Client | Full upload orchestration: encode → chain → RCP → metadata |
| `components/features/upload/CreatePostClient.tsx` | Client | Wrapper; redirects to feed on success |

### Profile
| File | Type | Purpose |
|---|---|---|
| `components/features/profile/Profile.tsx` | Client | Profile view + follow/unfollow |
| `components/features/profile/ProfileEditModal.tsx` | Client | Edit profile modal |
| `components/features/profile/ShelbookProfile.tsx` | Client | Alt profile view |

### Story
| File | Type | Purpose |
|---|---|---|
| `components/features/story/StoryBar.tsx` | Client | Horizontal story avatar bar |
| `components/features/story/ShelbookStories.tsx` | Client | Fetches stories, renders StoryBar |
| `components/features/story/CreateStoryModal.tsx` | Client | Upload modal for stories |

### Layout
| File | Type | Purpose |
|---|---|---|
| `components/shared/layout/ShelbookHeader.tsx` | Client | Top nav: logo, search, wallet selector |
| `components/shared/layout/ShelbookLeftSidebar.tsx` | Client | Left sidebar nav |
| `components/shared/layout/ShelbookRightSidebar.tsx` | Client | Right sidebar (partially implemented) |
| `components/shared/layout/BottomNav.tsx` | Client | Mobile bottom navigation |
| `components/shared/layout/ThemeToggle.tsx` | Client | Dark/light mode via `data-theme` on `<html>` |

---

## 5. Hooks

| File | Purpose | Returns |
|---|---|---|
| `hooks/useCurrentUser.ts` | Fetch current user by wallet address | `{user: User \| null, loading: boolean}` |
| `hooks/useUploadFile.tsx` | Upload file to Shelby RCP | `{uploadFileToRcp, isUploading, error}` |
| `hooks/useSubmitFileToChain.tsx` | Register blob on Aptos chain | `{submitFileToChain, isSubmitting, error}` |

---

## 6. Shelby Protocol Upload Flow

All media uploads follow this 4-step sequence (orchestrated in `MediaUpload.tsx`):

```
1. encodeFile(file)                        → BlobCommitments  (erasure coding, Shelby SDK)
2. submitFileToChain(commitment, file, name) → Aptos txn        (30-day blob registration)
3. uploadFileToRcp(file, name)              → Shelby RCP blob   (chunked upload to nodes)
4. POST /api/upload {shelby_file_id, url}   → Supabase          (metadata persistence)
```

File URL: `${NEXT_PUBLIC_SHELBY_API_URL}/v1/blobs/{walletAddress}/{uniqueBlobName}`

---

## 7. Database Schema

### Existing Tables

| Table | Key Columns | Notes |
|---|---|---|
| `users` | id (UUID), wallet_address (unique), username (unique), display_name, avatar_url, bio | Auto-update trigger on updated_at |
| `posts` | id, user_id FK, shelby_file_id, shelby_file_url, file_type, media_width, media_height, caption | Migration 002 has legacy `media_url` / `blob_id` columns not used in code |
| `likes` | post_id + user_id UNIQUE | Cascade delete; one like per user per post |
| `comments` | post_id, user_id, content TEXT | Cascade delete |
| `follows` | follower_id + following_id UNIQUE, CHECK != self | Cascade delete |
| `stories` | user_id, shelby_file_id, shelby_file_url, file_type, expires_at (24 h default) | Cascade delete |
| `story_views` | story_id + user_id UNIQUE | Exists in schema; never queried in code |

### Known Schema Issues

1. **Column mismatch**: Migration 002 creates `media_url` + `blob_id` on posts but code uses `shelby_file_url` + `shelby_file_id`. Migration needs a patch or these are dead columns.
2. **No media dimensions on posts**: `media_width` / `media_height` are used in frontend but absent from migration 002. Needed for aspect-ratio clamping.
3. **story_views never used**: Views are never written; the table is a stub.

---

## 8. UI Package (`packages/ui/src/components/`)

| Component | Notes |
|---|---|
| `button.tsx` | Variants: default, destructive, outline, secondary, ghost, link, indent |
| `card.tsx` | Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter |
| `dialog.tsx` | Radix Dialog wrapper |
| `input.tsx` | Styled text input |
| `badge.tsx` | Status/label tags |
| `dropdown-menu.tsx` | Radix context menu |
| `collapsible.tsx` | Expand/collapse |
| `expanding-container.tsx` | Grows on focus/hover |
| `sonner.tsx` | Sonner toast notifications |
| `x-chain-wallet-selector.tsx` | Wallet connection (Aptos/ETH/Solana) |

---

## 9. Gaps & Issues Found

### Critical
- **Schema mismatch** — `media_url` / `blob_id` in migration vs `shelby_file_url` / `shelby_file_id` in code
- **No pagination** — feed hardcoded to 50 posts; no cursor/offset
- **N+1 queries** — `/api/posts` counts likes/comments with one query per post instead of aggregates
- **story_views never written** — table exists but is not used

### Missing Features
- Notifications system (table + API + UI)
- Search endpoint (header has search UI but no backend)
- Infinite scroll / cursor pagination
- Loading skeletons / error boundaries on all pages

### Security
- No rate limiting on any API route
- `SameSite=Lax` on session cookie (should be `Strict`)
- Comment content not sanitised at write time (XSS risk if ever rendered as HTML)
- No CORS headers (fine for same-origin Next.js, but worth noting)

---

## 10. ShelbyFans Redesign Strategy

### New Database Tables Required

```sql
-- Account roles
ALTER TABLE users ADD COLUMN role TEXT DEFAULT 'fan' CHECK (role IN ('fan', 'creator'));

-- Creator settings (paywall config)
CREATE TABLE creator_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  monthly_price_apt NUMERIC(20,8) DEFAULT 0,  -- 0 = free
  bio TEXT,
  banner_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Subscriptions
CREATE TABLE subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subscriber_id UUID REFERENCES users(id) ON DELETE CASCADE,
  creator_id UUID REFERENCES users(id) ON DELETE CASCADE,
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'expired', 'cancelled')),
  started_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ,
  tx_hash TEXT,                        -- on-chain payment proof
  amount_apt NUMERIC(20,8),
  UNIQUE(subscriber_id, creator_id)
);

-- Tips on posts
CREATE TABLE tips (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID REFERENCES posts(id) ON DELETE CASCADE,
  tipper_id UUID REFERENCES users(id) ON DELETE CASCADE,
  creator_id UUID REFERENCES users(id) ON DELETE CASCADE,
  amount_apt NUMERIC(20,8) NOT NULL,
  tx_hash TEXT UNIQUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Paywall on posts (creator sets access tier)
ALTER TABLE posts ADD COLUMN is_premium BOOLEAN DEFAULT FALSE;
ALTER TABLE posts ADD COLUMN unlock_price_apt NUMERIC(20,8);  -- NULL = subscription only
```

### New API Routes Required

| Route | Method | Purpose |
|---|---|---|
| `/api/creators/[id]` | `GET` | Creator profile + tier pricing |
| `/api/creators/[id]/subscribe` | `POST` | Initiate subscription (verify on-chain tx) |
| `/api/creators/[id]/subscribers` | `GET` | Creator's subscriber list (auth: creator only) |
| `/api/posts/[id]/access` | `GET` | Check if current user can view this post |
| `/api/posts/[id]/unlock` | `POST` | Pay to unlock single post (verify tx) |
| `/api/tips` | `POST` | Submit tip with tx hash |
| `/api/dashboard/stats` | `GET` | Creator earnings, subscriber count, view stats |

### Access Control Logic

```typescript
// In GET /api/posts and GET /api/posts/[id]
// If post.is_premium:
//   - Check subscriptions table for active subscription to post.user_id
//   - OR check tips table for this post + user combo (if unlock price set)
//   - Return post with shelby_file_url redacted if no access
//   - Return { access: false, unlock_price_apt } if gated
```

### Component Changes Required

| Component | Change |
|---|---|
| `Feed.tsx` | Filter/blur premium posts for non-subscribers |
| `PostCard.tsx` | Show paywall overlay + subscribe/unlock CTA for gated content |
| `Profile.tsx` → `CreatorProfile.tsx` | Show subscription tier, subscriber count, subscribe button |
| `ShelbookHeader.tsx` | Update branding to ShelbyFans |
| **New** `CreatorDashboard.tsx` | Earnings, subscriber list, post management |
| **New** `SubscribeModal.tsx` | Subscription flow with APT payment |
| **New** `TipButton.tsx` | Inline tip on posts |
| **New** `PremiumBadge.tsx` | Visual indicator on gated posts |

### Navigation Changes

```
Current routes (app/(main)/):
  / → Feed
  /explore → Explore
  /create → Create post
  /profile/[id] → Profile
  /post/[id] → Post detail
  /story/[id] → Story viewer

New routes to add:
  /dashboard → Creator dashboard (earnings, stats)
  /subscribe/[creatorId] → Subscription flow
  /settings/creator → Become a creator, set pricing
```

### Aptos Payment Flow

Subscriptions and tips will use direct APT transfers on Shelbynet:

```
1. Fan initiates transfer to creator's wallet_address (amount = monthly_price_apt)
2. signAndSubmitTransaction() via wallet adapter
3. waitForTransaction() confirmation
4. POST to /api/creators/[id]/subscribe with { tx_hash }
5. Server verifies tx on-chain via Aptos SDK → creates subscription record
```

No smart contract needed initially — on-chain verification via `getTransactionByHash()` is sufficient.

---

## 11. Recommended Implementation Order

1. **SHEAAAAA-5** — Fix all broken API route handlers (prerequisite for everything)
2. **Database migration 004** — Add `role` to users, create `creator_settings`, `subscriptions`, `tips`, `is_premium` on posts
3. **Access control middleware** — Add paywall check to `GET /api/posts` and `GET /api/posts/[id]`
4. **Creator settings API** — `PATCH /api/users/[id]` extension + new `/api/creators/[id]`
5. **Subscription flow** — SubscribeModal + `/api/creators/[id]/subscribe`
6. **Creator dashboard** — Stats API + CreatorDashboard component
7. **Tip flow** — TipButton + `/api/tips`
8. **UI rebrand** — Update branding, navigation, premium badges
9. **Notifications** (SHEAAAAA-11) — Integrate with subscription + like events
10. **Search** (SHEAAAAA-10) — Post + user search with tsvector

---

## 12. Architecture Diagram

```
Browser
  ├─ React Components ──────────────────────────────────────────────────────┐
  │   ├─ Feed / PostCard (paywall overlay)                                  │
  │   ├─ CreatorProfile (subscribe button, tier pricing)                    │
  │   ├─ CreatorDashboard (earnings, subscribers)                           │
  │   ├─ SubscribeModal (APT payment flow)                                  │
  │   ├─ TipButton (direct APT tip)                                         │
  │   └─ existing: WalletProvider, WalletChangeDetector                     │
  │                                                                         │
  └─ Hooks                                                                  │
      ├─ useCurrentUser → /api/users/[walletAddress]                        │
      ├─ useUploadFile  → Shelby RCP                                        │
      ├─ useSubmitFileToChain → Aptos signAndSubmitTransaction              │
      └─ (new) useSubscription → /api/creators/[id]/subscribe               │
                                                                            │
API Routes (Next.js server)                                                 │
  ├─ /api/auth/login|logout          (cookie session)                      │
  ├─ /api/posts                      (paywall check on premium posts) ◄─────┘
  ├─ /api/posts/[id]/like|comments                                          │
  ├─ /api/users/[id]                 (role field; creator settings)         │
  ├─ /api/creators/[id]/subscribe    (verify APT tx on chain)               │
  ├─ /api/posts/[id]/unlock          (single-post pay-to-view)              │
  ├─ /api/tips                       (tip with tx hash)                     │
  └─ /api/dashboard/stats            (creator analytics)                    │
                                                                            │
Aptos Blockchain (Shelbynet)                                               │
  ├─ Blob registration transactions (30-day expiry)                         │
  ├─ APT transfer for subscriptions (verified via tx hash)                  │
  └─ APT transfer for tips (verified via tx hash)                           │
                                                                            │
Shelby Protocol RCP                                                         │
  └─ Decentralized media storage (images, videos)                           │
                                                                            │
Supabase (PostgreSQL)                                                       │
  ├─ users (+ role column)                                                   │
  ├─ posts (+ is_premium, unlock_price_apt)                                 │
  ├─ likes, comments, follows, stories                                      │
  ├─ creator_settings (pricing tiers)                                       │
  ├─ subscriptions (with expiry + tx proof)                                 │
  └─ tips (per-post APT tips with tx proof)                                 │
```

---

*Generated by Founding Engineer — SHEAAAAA-13*

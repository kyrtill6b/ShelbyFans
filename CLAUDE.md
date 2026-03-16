# CLAUDE.md — Shelbook

This is the primary context file. Read it before touching any code.

## Project Overview

Shelbook is a decentralized social media platform (Instagram-style) built on the Aptos blockchain using the Shelby Protocol for decentralized media storage. Users authenticate with Aptos wallets; media is stored on-chain via Shelby; metadata lives in Supabase (PostgreSQL).

Live: https://www.shelbook.xyz/

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16.1.6 (App Router) |
| Runtime | Bun (use Bun APIs, not Node.js directly) |
| UI | React 19, Tailwind CSS v4 |
| Database | Supabase (PostgreSQL) via `@supabase/supabase-js` v2 |
| Blockchain | Aptos (`@aptos-labs/ts-sdk` v5, `@aptos-labs/wallet-adapter-react` v8) |
| Decentralized Storage | Shelby Protocol (`@shelby-protocol/sdk` v0.2.4) |
| UI Components | Local package at `packages/ui` (`@shelby-protocol/ui`) |
| Type checking | TypeScript 5, strict mode |

---

## Folder Structure

```
app/                         # Next.js App Router
  (main)/                    # Route group: authenticated pages (layout has sidebar/nav)
    page.tsx                 # Feed homepage
    create/page.tsx          # Create post
    explore/page.tsx         # Explore
    profile/[id]/page.tsx    # User profile
    post/[id]/page.tsx       # Post detail
    story/[id]/page.tsx      # Story viewer
  api/                       # API routes (server-side only)
    auth/login/route.ts      # POST: wallet login, set session cookie
    auth/logout/route.ts     # POST: clear session cookie
    posts/route.ts           # GET all posts, POST create post
    posts/[id]/route.ts      # GET single post, DELETE
    posts/[id]/like/route.ts # POST: toggle like
    posts/[id]/comments/route.ts # POST: add comment
    stories/route.ts         # POST: create story
    users/[id]/route.ts      # GET user profile+stats, PATCH upsert profile
    users/[id]/follow/route.ts   # POST: toggle follow
    upload/route.ts          # POST: save post metadata to Supabase
  layout.tsx                 # Root layout: WalletProvider, Toaster
  globals.css                # Global styles + CSS variables

components/
  WalletProvider.tsx         # Aptos wallet adapter setup
  features/                  # Feature-grouped client components
    auth/WalletChangeDetector.tsx  # Auto re-login on wallet switch/disconnect
    post/                    # Feed, PostCard, PostDetail, CreatePostBox, ExploreGrid
    upload/                  # CreatePostClient, MediaUpload
    profile/                 # Profile, ProfileEditModal, ShelbookProfile
    story/                   # StoryBar, ShelbookStories, CreateStoryModal
  shared/                    # Reusable layout components
    layout/                  # ShelbookHeader, ShelbookLeftSidebar, ShelbookRightSidebar,
                             #   BottomNav, ThemeToggle

hooks/
  useCurrentUser.ts          # Fetch current user via wallet address
  useUploadFile.tsx          # Upload file to Shelby RCP
  useSubmitFileToChain.tsx   # Submit blob registration to Aptos blockchain

lib/
  core/
    supabase.ts              # Supabase anon client + server client (service role)
    utils.ts                 # cn(), formatDate(), truncateAddress()
    features/
      auth.ts                # getSession(), getCurrentUser() — server-side
      session-client.ts      # Client-side session cookie helpers

types/
  index.ts                   # Shared types: User, Post, Like, Comment, Follow, Auth

utils/
  client.ts                  # Singleton Aptos + Shelby client instances
  encodeFile.ts              # File encoding with erasure coding (Shelby SDK)

database/
  migrations/
    001_initial_schema.sql   # users table
    002_complete_schema.sql  # posts, likes, comments, follows
    003_stories_schema.sql   # stories, story_views

packages/ui/                 # Local UI component library (@shelby-protocol/ui)
  src/
    components/              # button, card, dialog, dropdown-menu, input, badge,
                             #   sonner (toasts), x-chain-wallet-selector
    lib/utils.ts
```

---

## Naming Conventions

- **Files**: `PascalCase` for React components (`PostCard.tsx`), `camelCase` for utilities and hooks (`useCurrentUser.ts`, `encodeFile.ts`)
- **Directories**: `camelCase` (`features/`, `shared/`)
- **Route groups**: `(main)` — parentheses denote Next.js route groups (no URL segment)
- **API routes**: `route.ts` inside descriptive directories (e.g., `posts/[id]/like/route.ts`)
- **Types**: PascalCase interfaces in `types/index.ts`
- **CSS classes**: Custom utility classes in `globals.css` (`.glass-card`, `.surface-2`, `.muted`, `.brand-strong`)

---

## Path Aliases

```json
"@/*"                          → "./*"          (project root)
"@shelby-protocol/ui/*"        → "./packages/ui/src/*"
"@shelby-protocol/ui/components/*" → "./packages/ui/src/components/*"
"@shelby-protocol/ui/lib/*"    → "./packages/ui/src/lib/*"
```

Always import using `@/` aliases, never relative paths that escape the project root.

---

## Key Patterns

### Auth

- Wallet-based auth only — no passwords, no email
- Session stored as a 7-day cookie containing `{walletAddress, userId, expiresAt}`
- Server-side: use `getCurrentUser()` from `lib/core/features/auth.ts` in API routes
- Client-side: use `useCurrentUser()` hook
- `WalletChangeDetector` component (mounted in root layout) handles wallet switches and auto-re-logs in

### Supabase Clients

```typescript
// Client-side (anon key, in browser/client components)
import { supabase } from '@/lib/core/supabase'

// Server-side (service role key, in API routes only — never expose to client)
import { createServerClient } from '@/lib/core/supabase'
const supabase = createServerClient()
```

Never use the service role key in client components.

### Aptos + Shelby Clients

```typescript
// Singleton instances — import these, don't construct new ones
import { getAptosClient, getShelbyClient } from '@/utils/client'
```

Network: `Network.SHELBYNET` (Aptos testnet for Shelby Protocol)

### Media Upload Flow

All media uploads follow this 4-step sequence:

1. **Encode** — `encodeFile(file)` uses Shelby SDK erasure coding, returns `BlobCommitments`
2. **Register on chain** — `submitFileToChain(commitment, file, uniqueBlobName)` via `useSubmitFileToChain`
3. **Upload to Shelby RCP** — `uploadFileToRcp(file, uniqueBlobName)` via `useUploadFile`
4. **Save metadata** — POST to `/api/upload` with `shelby_file_id`, `shelby_file_url`, `caption`

File URL pattern: `${NEXT_PUBLIC_SHELBY_API_URL}/v1/blobs/{walletAddress}/{uniqueBlobName}`

### Styling

- Tailwind CSS v4 with PostCSS
- Use `cn()` from `@/lib/core/utils` for conditional class merging (wraps `clsx` + `tailwind-merge`)
- Dark mode: toggled via `data-theme="dark|light"` on `<html>`, stored in `localStorage` as `shelby-theme`
- Brand gradient: `from-emerald-400 via-sky-400 to-fuchsia-400`

### Error Handling in API Routes

- Return `200` with `{error: string, data: []}` for graceful degradation (mock data fallback), not `500`
- Always handle the case where DB is unavailable (feed has mock post fallback)
- Log errors server-side; return minimal error info to client

### Server vs Client Components

- Default to **server components** in `app/` unless interactivity is needed
- Add `'use client'` only when using hooks, event handlers, or browser APIs
- Async server components fetch data directly; pass as props to client components

---

## Dev Setup

### Prerequisites

- Bun (runtime + package manager)
- Supabase CLI
- An Aptos-compatible wallet (Petra, Pontem, etc.)

### Install & Run

```bash
bun install
cp .env.example .env.local   # fill in required values
bun run dev
```

### Database Setup

```bash
bun run supabase:login
bun run supabase:link         # link to your Supabase project
bun run supabase:db:push      # apply all migrations
bun run supabase:types        # regenerate TypeScript types
```

### Type Checking

```bash
bunx tsc --noEmit
# or
bun run typecheck             # if script exists
```

Always run type checking after changes. Strict mode is enforced — no `any` casts without justification.

---

## Required Environment Variables

```bash
# Supabase — required
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key   # server-side only, never expose

# Shelby Protocol — optional (falls back to public endpoint)
NEXT_PUBLIC_SHELBY_API_URL=https://api.shelbynet.shelby.xyz
NEXT_PUBLIC_SHELBY_API_KEY=your-shelby-api-key

# Aptos — optional
NEXT_PUBLIC_APTOS_API_KEY=your-aptos-api-key

# Transaction sponsorship — optional (enables gasless txns for users)
NEXT_PUBLIC_SPONSOR_ACCOUNT_ADDRESS=0x...
NEXT_PUBLIC_SPONSOR_PRIVATE_KEY=ed25519-priv-0x...

# OpenAI — optional
OPENAI_API_KEY=your-openai-key
```

`NEXT_PUBLIC_*` variables are exposed to the browser. Never put secrets in `NEXT_PUBLIC_` vars.

---

## Constraints & Rules

- **Never commit `.env` files** containing real keys
- **Use Bun APIs** where possible (e.g., `Bun.file`, `Bun.serve`) over raw Node.js equivalents
- **No `any` casts** unless unavoidable — document why if you use one
- **Strict TypeScript** — `strict: true` in tsconfig, respect it
- **No new UI component files** in `components/` without checking `packages/ui/src/components/` first
- **Blob expiration defaults to 30 days** — do not change without discussion
- **Session cookie is 7 days** — do not change without updating both `api/auth/login/route.ts` and `lib/core/features/session-client.ts`
- **Do not refactor outside task scope** — targeted changes only
- **Middleware is intentionally minimal** — don't add auth logic there without CEO approval

---

## Database Schema Summary

| Table | Key Columns |
|---|---|
| `users` | `id` (uuid), `wallet_address` (unique), `username`, `display_name`, `avatar_url`, `bio` |
| `posts` | `id`, `user_id` FK, `shelby_file_id`, `shelby_file_url`, `file_type`, `caption` |
| `likes` | `post_id` + `user_id` unique |
| `comments` | `post_id`, `user_id`, `content` |
| `follows` | `follower_id` + `following_id` unique, self-follow prevented |
| `stories` | `user_id`, `shelby_file_id`, `shelby_file_url`, `file_type`, `expires_at` (24hr) |
| `story_views` | `story_id` + `user_id` unique |

All tables have `created_at` / `updated_at` with auto-update triggers.

---

## Local Packages

`@shelby-protocol/ui` is a local workspace package at `packages/ui`. It is transpiled by Next.js (`transpilePackages` in `next.config.ts`). When adding new shared components, put them there.

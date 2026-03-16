'use client'

import { useEffect, useState, useCallback } from 'react'
import { useWallet } from '@aptos-labs/wallet-adapter-react'
import PostCard from './PostCard'
import CreatePostBox from './CreatePostBox'
import { useInfiniteScroll } from '@/hooks/useInfiniteScroll'
import type { Post } from '@/types'

// Mock posts for demo purposes
const MOCK_POSTS: Post[] = [
  {
    id: 'mock-1',
    user_id: 'demo-user-1',
    shelby_file_id: 'demo-file-1',
    shelby_file_url: 'https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?w=800&h=1000&fit=crop',
    file_type: 'image',
    media_width: 800,
    media_height: 1000,
    caption: 'Golden hour vibes ✨ Exclusive content only on ShelbyFans 💎',
    created_at: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    user: {
      id: 'demo-user-1',
      wallet_address: '0x1234567890abcdef1234567890abcdef12345678',
      username: 'shelbyfans',
      display_name: 'ShelbyFans',
      avatar_url: 'https://i.pravatar.cc/150?img=47',
      bio: 'Official ShelbyFans demo account',
      created_at: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
      updated_at: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
    },
    likes_count: 342,
    comments_count: 28,
    is_liked: false,
  },
  {
    id: 'mock-2',
    user_id: 'demo-user-2',
    shelby_file_id: 'demo-file-2',
    shelby_file_url: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=800&h=1000&fit=crop',
    file_type: 'image',
    media_width: 800,
    media_height: 1000,
    caption: 'Summer collection drop 🌊🔥 Subscribe to see more behind-the-scenes!',
    created_at: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
    user: {
      id: 'demo-user-2',
      wallet_address: '0xabcdef1234567890abcdef1234567890abcdef12',
      username: 'shelbyfans',
      display_name: 'ShelbyFans',
      avatar_url: 'https://i.pravatar.cc/150?img=49',
      bio: 'Official ShelbyFans demo account',
      created_at: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString(),
      updated_at: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString(),
    },
    likes_count: 521,
    comments_count: 43,
    is_liked: true,
  },
  {
    id: 'mock-3',
    user_id: 'demo-user-3',
    shelby_file_id: 'demo-file-3',
    shelby_file_url: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=800&h=1000&fit=crop',
    file_type: 'image',
    media_width: 800,
    media_height: 1000,
    caption: 'New week, new content 🖤 On-chain exclusives powered by Shelby Protocol',
    created_at: new Date(Date.now() - 8 * 60 * 60 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 8 * 60 * 60 * 1000).toISOString(),
    user: {
      id: 'demo-user-3',
      wallet_address: '0x7890abcdef1234567890abcdef1234567890abcd',
      username: 'shelbyfans',
      display_name: 'ShelbyFans',
      avatar_url: 'https://i.pravatar.cc/150?img=44',
      bio: 'Official ShelbyFans demo account',
      created_at: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString(),
      updated_at: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString(),
    },
    likes_count: 189,
    comments_count: 17,
    is_liked: false,
  },
  {
    id: 'mock-4',
    user_id: 'demo-user-4',
    shelby_file_id: 'demo-file-4',
    shelby_file_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=800&h=1000&fit=crop',
    file_type: 'image',
    media_width: 800,
    media_height: 1000,
    caption: 'Studio session 📸 Dropping a new exclusive set tonight for subscribers only 💫',
    created_at: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString(),
    user: {
      id: 'demo-user-4',
      wallet_address: '0xdeadbeef1234567890abcdef1234567890abcdef',
      username: 'shelbyfans',
      display_name: 'ShelbyFans',
      avatar_url: 'https://i.pravatar.cc/150?img=32',
      bio: 'Official ShelbyFans demo account',
      created_at: new Date(Date.now() - 45 * 24 * 60 * 60 * 1000).toISOString(),
      updated_at: new Date(Date.now() - 45 * 24 * 60 * 60 * 1000).toISOString(),
    },
    likes_count: 407,
    comments_count: 31,
    is_liked: false,
  },
]

const PAGE_SIZE = 12

export default function Feed() {
  const { connected } = useWallet()
  const [posts, setPosts] = useState<Post[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [hasMore, setHasMore] = useState(true)
  const [nextCursor, setNextCursor] = useState<string | null>(null)
  const [usingMock, setUsingMock] = useState(false)

  const fetchPosts = useCallback(async (cursor: string | null = null) => {
    const isFresh = cursor === null
    if (isFresh) {
      setIsLoading(true)
    } else {
      setIsLoadingMore(true)
    }

    try {
      const url = cursor
        ? `/api/posts?limit=${PAGE_SIZE}&cursor=${encodeURIComponent(cursor)}`
        : `/api/posts?limit=${PAGE_SIZE}`
      const data = await fetch(url).then(r => r.json())

      if (data.error) console.warn('Posts API warning:', data.error)

      const fetched: Post[] = data.posts ?? []

      if (isFresh && fetched.length === 0) {
        setPosts(MOCK_POSTS)
        setUsingMock(true)
        setHasMore(false)
        return
      }

      setPosts(prev => isFresh ? fetched : [...prev, ...fetched])
      setHasMore(data.hasMore ?? false)
      setNextCursor(data.nextCursor ?? null)
    } catch (err) {
      console.error('Error fetching posts:', err)
      if (cursor === null) {
        setPosts(MOCK_POSTS)
        setUsingMock(true)
        setHasMore(false)
      }
    } finally {
      setIsLoading(false)
      setIsLoadingMore(false)
    }
  }, [])

  useEffect(() => { fetchPosts(null) }, [fetchPosts])

  const loadMore = useCallback(() => {
    if (!isLoadingMore && hasMore && nextCursor && !usingMock) {
      fetchPosts(nextCursor)
    }
  }, [isLoadingMore, hasMore, nextCursor, usingMock, fetchPosts])

  const sentinelRef = useInfiniteScroll({ onLoadMore: loadMore, hasMore: hasMore && !usingMock, isLoading: isLoadingMore })

  if (isLoading) {
    return (
      <div className="text-center py-12">
        <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-blue-500 border-r-transparent"></div>
        <p className="text-gray-600 dark:text-gray-400 mt-4">Loading posts...</p>
      </div>
    )
  }

  return (
    <div>
      {/* Create box — full width above the grid */}
      {connected && <CreatePostBox />}

      {/* Posts Feed — 2-column grid on md+ */}
      <section aria-label="Feed" className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {posts.map((post) => (
          <PostCard key={post.id} post={post} />
        ))}
      </section>

      {/* Infinite scroll sentinel — spans full width outside the grid */}
      {!usingMock && (
        <div ref={sentinelRef} className="col-span-full py-2">
          {isLoadingMore && (
            <div className="flex justify-center py-4">
              <div className="h-6 w-6 animate-spin rounded-full border-2 border-blue-500 border-r-transparent" />
            </div>
          )}
          {!hasMore && posts.length > 0 && (
            <p className="text-center text-xs text-muted py-4">You&apos;re all caught up</p>
          )}
        </div>
      )}

      {usingMock && (
        <div className="mt-6 p-4 bg-blue-900/20 rounded-lg text-center">
          <p className="text-sm text-blue-400">
            These are demo posts. Create your first post to see your own content!
          </p>
        </div>
      )}
    </div>
  )
}

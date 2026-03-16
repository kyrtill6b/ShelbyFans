'use client'

import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import type { User, Post } from '@/types'

interface SearchResults {
  users: User[]
  posts: Post[]
}

function useDebounce<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delayMs)
    return () => clearTimeout(id)
  }, [value, delayMs])
  return debounced
}

export default function ExploreSearch() {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchResults | null>(null)
  const [loading, setLoading] = useState(false)
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const debouncedQuery = useDebounce(query, 300)

  useEffect(() => {
    if (debouncedQuery.length < 2) {
      setResults(null)
      setOpen(false)
      return
    }

    let cancelled = false
    setLoading(true)

    fetch(`/api/search?q=${encodeURIComponent(debouncedQuery)}`)
      .then(r => r.json())
      .then((data: SearchResults) => {
        if (!cancelled) {
          setResults(data)
          setOpen(true)
          setLoading(false)
        }
      })
      .catch(() => {
        if (!cancelled) setLoading(false)
      })

    return () => { cancelled = true }
  }, [debouncedQuery])

  // Close dropdown on outside click
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  const hasResults = results && (results.users.length > 0 || results.posts.length > 0)

  return (
    <div ref={containerRef} className="relative mb-6">
      <div className="relative">
        <svg
          className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted pointer-events-none"
          fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
        <input
          type="search"
          value={query}
          onChange={e => setQuery(e.target.value)}
          onFocus={() => hasResults && setOpen(true)}
          placeholder="Search people and posts..."
          className="w-full pl-10 pr-4 py-2.5 bg-surface border border-border/70 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand/40 placeholder:text-muted"
        />
        {loading && (
          <div className="absolute right-3.5 top-1/2 -translate-y-1/2">
            <div className="w-4 h-4 border-2 border-brand/30 border-t-brand rounded-full animate-spin" />
          </div>
        )}
      </div>

      {open && results && (
        <div className="absolute z-50 top-full mt-1 w-full fb-card rounded-xl shadow-lg overflow-hidden">
          {!hasResults ? (
            <div className="px-4 py-6 text-center text-sm text-muted">
              No results for &ldquo;{debouncedQuery}&rdquo;
            </div>
          ) : (
            <div className="max-h-96 overflow-y-auto divide-y divide-border/50">
              {results.users.length > 0 && (
                <div>
                  <p className="px-4 pt-3 pb-1 text-[11px] uppercase tracking-[0.14em] font-semibold text-muted">
                    People
                  </p>
                  {results.users.map(user => (
                    <Link
                      key={user.id}
                      href={`/profile/${user.id}`}
                      onClick={() => setOpen(false)}
                      className="flex items-center gap-3 px-4 py-2.5 hover:bg-surface-2 transition-colors"
                    >
                      <div className="w-9 h-9 rounded-full bg-surface-2 overflow-hidden shrink-0">
                        {user.avatar_url ? (
                          <img src={user.avatar_url} alt={user.display_name || user.username || ''} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-sm font-semibold text-muted">
                            {(user.display_name || user.username || '?')[0].toUpperCase()}
                          </div>
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">
                          {user.display_name || user.username || 'Anonymous'}
                        </p>
                        {user.username && (
                          <p className="text-xs text-muted truncate">@{user.username}</p>
                        )}
                      </div>
                    </Link>
                  ))}
                </div>
              )}

              {results.posts.length > 0 && (
                <div>
                  <p className="px-4 pt-3 pb-1 text-[11px] uppercase tracking-[0.14em] font-semibold text-muted">
                    Posts
                  </p>
                  {results.posts.map(post => (
                    <Link
                      key={post.id}
                      href={`/post/${post.id}`}
                      onClick={() => setOpen(false)}
                      className="flex items-center gap-3 px-4 py-2.5 hover:bg-surface-2 transition-colors"
                    >
                      <div className="w-10 h-10 rounded-lg bg-surface-2 overflow-hidden shrink-0">
                        {post.file_type === 'image' && post.shelby_file_url ? (
                          <img src={post.shelby_file_url} alt={post.caption || 'Post'} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-muted">
                            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                              <path d="M15 10l4.553-2.276A1 1 0 0121 8.723v6.554a1 1 0 01-1.447.894L15 14v-4zM3 8a2 2 0 012-2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V8z" />
                            </svg>
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm text-muted truncate">
                          {post.caption || 'No caption'}
                        </p>
                        <p className="text-xs text-muted/60 truncate">
                          by {post.user?.display_name || post.user?.username || 'Unknown'}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

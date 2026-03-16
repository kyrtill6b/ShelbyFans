'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import type { Post } from '@/types'

export default function CollectionsGrid() {
  const [posts, setPosts] = useState<Post[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    fetch('/api/saved-posts')
      .then((r) => r.json())
      .then((data) => {
        setPosts(data.posts ?? [])
      })
      .catch((err) => {
        console.error('CollectionsGrid fetch error:', err)
      })
      .finally(() => {
        setIsLoading(false)
      })
  }, [])

  if (isLoading) {
    return (
      <div className="grid auto-rows-[200px] grid-cols-2 gap-1 md:auto-rows-[250px] md:grid-cols-3 lg:grid-cols-4 animate-pulse">
        {Array.from({ length: 12 }).map((_, i) => (
          <div key={i} className="bg-surface-2" />
        ))}
      </div>
    )
  }

  if (posts.length === 0) {
    return (
      <div className="fb-card flex items-center justify-center py-16 text-sm text-muted rounded-2xl">
        No saved posts yet. Tap the bookmark icon on any post to save it.
      </div>
    )
  }

  return (
    <section
      aria-label="Collections"
      className="grid auto-rows-[200px] grid-cols-2 gap-1 md:auto-rows-[250px] md:grid-cols-3 lg:grid-cols-4"
    >
      {posts.map((post, index) => {
        const spanClass =
          index % 7 === 0
            ? 'md:col-span-2 md:row-span-2'
            : index % 7 === 3
            ? 'md:col-span-2 md:row-span-1'
            : 'md:col-span-1 md:row-span-1'

        return (
          <Link
            key={post.id}
            href={`/post/${post.id}`}
            className={`group relative overflow-hidden bg-gray-200 dark:bg-gray-800 ${spanClass}`}
          >
            <div className="relative h-full w-full">
              {post.file_type === 'image' ? (
                <img
                  src={post.shelby_file_url}
                  alt={post.caption || 'Saved post'}
                  className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                />
              ) : (
                <video
                  src={post.shelby_file_url}
                  className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                  muted
                  loop
                />
              )}
            </div>

            <div className="pointer-events-none absolute inset-0 bg-black/40 opacity-0 transition-opacity duration-200 group-hover:opacity-100" />
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-0 transition-opacity duration-200 group-hover:opacity-100">
              <div className="flex items-center gap-4 text-white font-semibold">
                <span className="flex items-center gap-1">
                  <svg className="w-6 h-6" fill="white" viewBox="0 0 24 24">
                    <path d="M4.318 6.318a4.5 4.5 0 0 0 0 6.364L12 20.364l7.682-7.682a4.5 4.5 0 0 0-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 0 0-6.364 0Z" />
                  </svg>
                  {post.likes_count || 0}
                </span>
                <span className="flex items-center gap-1">
                  <svg className="w-6 h-6" fill="white" viewBox="0 0 24 24">
                    <path d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                  </svg>
                  {post.comments_count || 0}
                </span>
              </div>
            </div>
          </Link>
        )
      })}
    </section>
  )
}

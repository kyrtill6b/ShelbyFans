'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Post, Comment } from '@/types'
import { formatDate } from '@/lib/core/utils'
import Link from 'next/link'

interface PostDetailProps {
  postId: string
}

function IconHeart(props: { filled?: boolean; className?: string }) {
  return (
    <svg
      className={props.className}
      fill={props.filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      viewBox="0 0 24 24"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
      />
    </svg>
  )
}

function IconComment(props: { className?: string }) {
  return (
    <svg className={props.className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
    </svg>
  )
}

function IconTip(props: { className?: string }) {
  return (
    <svg className={props.className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1.41 16.09V20h-2.67v-1.93c-1.71-.36-3.16-1.46-3.27-3.4h1.96c.1 1.05.82 1.87 2.65 1.87 1.96 0 2.4-.98 2.4-1.59 0-.83-.44-1.61-2.67-2.14-2.48-.6-4.18-1.62-4.18-3.67 0-1.72 1.39-2.84 3.11-3.21V4h2.67v1.95c1.86.45 2.79 1.86 2.85 3.39H14.3c-.05-1.11-.64-1.87-2.22-1.87-1.5 0-2.4.68-2.4 1.64 0 .84.65 1.39 2.67 1.91s4.18 1.39 4.18 3.91c-.01 1.83-1.38 2.83-3.12 3.16z" />
    </svg>
  )
}

export default function PostDetail({ postId }: PostDetailProps) {
  const [post, setPost] = useState<Post | null>(null)
  const [comments, setComments] = useState<Comment[]>([])
  const [newComment, setNewComment] = useState('')
  const [isLiked, setIsLiked] = useState(false)
  const [likesCount, setLikesCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [submittingComment, setSubmittingComment] = useState(false)
  const router = useRouter()

  useEffect(() => {
    fetchPost()
    fetchComments()
  }, [postId])

  const fetchPost = async () => {
    try {
      const response = await fetch(`/api/posts/${postId}`)
      if (!response.ok) throw new Error('Failed to fetch post')
      const data = await response.json()
      setPost(data.post)
      setIsLiked(data.post.is_liked || false)
      setLikesCount(data.post.likes_count || 0)
    } catch (error) {
      console.error('Error fetching post:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchComments = async () => {
    try {
      const response = await fetch(`/api/posts/${postId}/comments`)
      if (!response.ok) throw new Error('Failed to fetch comments')
      const data = await response.json()
      setComments(data.comments || [])
    } catch (error) {
      console.error('Error fetching comments:', error)
    }
  }

  const handleLike = async () => {
    try {
      const response = await fetch(`/api/posts/${postId}/like`, {
        method: isLiked ? 'DELETE' : 'POST',
      })
      if (response.ok) {
        setIsLiked(!isLiked)
        setLikesCount(prev => isLiked ? prev - 1 : prev + 1)
      }
    } catch (error) {
      console.error('Error toggling like:', error)
    }
  }

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newComment.trim() || submittingComment) return
    setSubmittingComment(true)
    try {
      const response = await fetch(`/api/posts/${postId}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: newComment }),
      })
      if (response.ok) {
        const data = await response.json()
        setComments(prev => [...prev, data.comment])
        setNewComment('')
      }
    } catch (error) {
      console.error('Error submitting comment:', error)
    } finally {
      setSubmittingComment(false)
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-pink-500 border-t-transparent" />
      </div>
    )
  }

  if (!post) {
    return (
      <div className="text-center py-12">
        <p className="text-[#888]">Post not found</p>
        <button
          onClick={() => router.push('/')}
          className="mt-4 px-4 py-2 rounded-xl bg-gradient-to-r from-pink-500 to-purple-600 text-white font-semibold"
        >
          Go Home
        </button>
      </div>
    )
  }

  const detailAspectRatio = (() => {
    const w = post.media_width
    const h = post.media_height
    if (!w || !h || w <= 0 || h <= 0) return 1
    return w / h
  })()

  return (
    <div className="max-w-5xl mx-auto py-6 px-4">
      <div className="rounded-2xl border border-[#2d2d2d] bg-[#1a1a1a] overflow-hidden grid md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">

        {/* Media */}
        <div
          className="relative w-full bg-black overflow-hidden"
          style={{ aspectRatio: String(detailAspectRatio), maxHeight: '85vh' }}
        >
          {post.file_type === 'image' ? (
            <img
              src={post.shelby_file_url}
              alt={post.caption || 'Post image'}
              className="h-full w-full object-contain"
              loading="lazy"
              decoding="async"
              onError={(e) => { e.currentTarget.src = '/placeholder-image.svg' }}
            />
          ) : (
            <video
              src={post.shelby_file_url}
              controls
              className="h-full w-full object-contain"
              preload="metadata"
            />
          )}
        </div>

        {/* Right Panel */}
        <div className="flex flex-col border-t border-[#2d2d2d] md:border-t-0 md:border-l md:border-[#2d2d2d]">

          {/* Creator Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-[#2d2d2d]">
            <Link href={`/profile/${post.user_id}`} className="flex items-center gap-2.5 group">
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-pink-500 to-purple-600 flex items-center justify-center overflow-hidden">
                {post.user?.avatar_url ? (
                  <img
                    src={post.user.avatar_url}
                    alt={post.user.display_name || post.user.username}
                    className="w-full h-full rounded-full object-cover"
                  />
                ) : (
                  <span className="text-sm text-white font-semibold">
                    {(post.user?.display_name || post.user?.username || 'U')[0].toUpperCase()}
                  </span>
                )}
              </div>
              <div>
                <p className="text-sm font-semibold text-white group-hover:text-pink-400 transition-colors">
                  {post.user?.display_name || post.user?.username || 'Unknown Creator'}
                </p>
                <p className="text-xs text-[#666]">{formatDate(post.created_at)}</p>
              </div>
            </Link>
            <button className="px-3 py-1.5 rounded-full text-xs font-semibold bg-gradient-to-r from-pink-500 to-purple-600 text-white hover:brightness-110 transition-all">
              Subscribe
            </button>
          </div>

          {/* Actions */}
          <div className="px-4 py-3 flex items-center gap-4 border-b border-[#2d2d2d]">
            <button
              onClick={handleLike}
              className={`flex items-center gap-1.5 transition-colors ${
                isLiked ? 'text-pink-400' : 'text-[#888] hover:text-pink-400'
              }`}
            >
              <IconHeart filled={isLiked} className="w-6 h-6" />
              <span className="text-sm font-medium">{likesCount}</span>
            </button>
            <button className="flex items-center gap-1.5 text-[#888] hover:text-gray-300 transition-colors">
              <IconComment className="w-6 h-6" />
              <span className="text-sm font-medium">{comments.length}</span>
            </button>
            <button className="flex items-center gap-1.5 ml-auto px-3 py-1.5 rounded-full text-xs font-semibold border border-[#2d2d2d] text-[#888] hover:border-yellow-500/50 hover:text-yellow-400 transition-colors">
              <IconTip className="w-4 h-4" />
              Tip
            </button>
          </div>

          {/* Caption */}
          {post.caption && (
            <div className="px-4 py-3 border-b border-[#2d2d2d]">
              <Link href={`/profile/${post.user_id}`}>
                <span className="text-sm font-semibold text-white hover:text-pink-400 transition-colors">
                  {post.user?.display_name || post.user?.username || 'Creator'}
                </span>
              </Link>
              <span className="ml-2 text-sm text-gray-300">{post.caption}</span>
            </div>
          )}

          {/* Comments */}
          <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3 min-h-0 max-h-64">
            {comments.length === 0 && (
              <p className="text-xs text-[#555] text-center py-4">No comments yet. Be the first!</p>
            )}
            {comments.map((comment) => (
              <div key={comment.id} className="flex gap-2">
                <div className="w-7 h-7 rounded-full bg-gradient-to-br from-pink-500/60 to-purple-600/60 flex items-center justify-center flex-shrink-0">
                  <span className="text-[10px] text-white font-semibold">
                    {(comment.user?.display_name || comment.user?.username || 'U')[0].toUpperCase()}
                  </span>
                </div>
                <div>
                  <Link href={`/profile/${comment.user_id}`}>
                    <span className="text-xs font-semibold text-white hover:text-pink-400 transition-colors">
                      {comment.user?.display_name || comment.user?.username || 'Fan'}
                    </span>
                  </Link>
                  <span className="ml-1.5 text-xs text-gray-400">{comment.content}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Comment Form */}
          <div className="border-t border-[#2d2d2d] p-3 mt-auto">
            <form onSubmit={handleSubmitComment} className="flex gap-2">
              <input
                type="text"
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Add a comment..."
                className="flex-1 px-3 py-2 rounded-xl bg-[#222] border border-[#2d2d2d] text-sm text-white placeholder-[#555] focus:outline-none focus:border-pink-500/50"
                disabled={submittingComment}
              />
              <button
                type="submit"
                disabled={!newComment.trim() || submittingComment}
                className="px-3 py-2 rounded-xl bg-gradient-to-r from-pink-500 to-purple-600 text-white text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed hover:brightness-110 transition-all"
              >
                {submittingComment ? '...' : 'Post'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}

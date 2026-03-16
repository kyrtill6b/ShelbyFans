'use client'

import { useState } from 'react'
import { Post, CreatorSettings } from '@/types'
import { formatDate } from '@/lib/core/utils'
import Link from 'next/link'
import PaywallOverlay from '@/components/features/creator/PaywallOverlay'
import TipButton from '@/components/features/creator/TipButton'
import SubscribeModal from '@/components/features/creator/SubscribeModal'
import { useWallet } from '@aptos-labs/wallet-adapter-react'
import { getAptosClient } from '@/utils/client'
import { toast } from 'sonner'

interface PostCardProps {
  post: Post
}

function IconHeart(props: { filled?: boolean; className?: string }) {
  return (
    <svg className={props.className} fill={props.filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 0 0 0 6.364L12 20.364l7.682-7.682a4.5 4.5 0 0 0-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 0 0-6.364 0Z" />
    </svg>
  )
}

function IconComment(props: { className?: string }) {
  return (
    <svg className={props.className} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
    </svg>
  )
}

function IconShare(props: { className?: string }) {
  return (
    <svg className={props.className} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
    </svg>
  )
}

function IconBookmark(props: { filled?: boolean; className?: string }) {
  return (
    <svg className={props.className} fill={props.filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M5 5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16l-7-3.5L5 21V5Z" />
    </svg>
  )
}

function IconDots(props: { className?: string }) {
  return (
    <svg className={props.className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2Zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2Zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2Z" />
    </svg>
  )
}

export default function PostCard({ post }: PostCardProps) {
  const { account, signAndSubmitTransaction } = useWallet()
  const [isLiked, setIsLiked] = useState(post.is_liked || false)
  const [likesCount, setLikesCount] = useState(post.likes_count || 0)
  const [isSaved, setIsSaved] = useState(post.is_saved || false)
  const [showTapHeart, setShowTapHeart] = useState(false)
  const [hasAccess, setHasAccess] = useState(post.access !== false)
  const [showSubscribeModal, setShowSubscribeModal] = useState(false)
  const [creatorSettings, setCreatorSettings] = useState<CreatorSettings | null>(null)
  const [unlocking, setUnlocking] = useState(false)

  const handleLike = async () => {
    try {
      const response = await fetch(`/api/posts/${post.id}/like`, {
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

  const handleDoubleTap = () => {
    if (hasAccess && !isLiked) {
      void handleLike()
    }
    if (hasAccess) {
      setShowTapHeart(true)
      window.setTimeout(() => setShowTapHeart(false), 260)
    }
  }

  const handleSubscribeClick = async () => {
    if (!creatorSettings) {
      try {
        const res = await fetch(`/api/creators/${post.user_id}`)
        if (res.ok) {
          const data = await res.json()
          setCreatorSettings(data.settings)
        }
      } catch {
        // ignore
      }
    }
    setShowSubscribeModal(true)
  }

  const handleUnlock = async () => {
    if (!account || !signAndSubmitTransaction) {
      toast.error('Connect your wallet to unlock')
      return
    }
    if (unlocking || !post.unlock_price_apt) return
    setUnlocking(true)

    try {
      const aptos = getAptosClient()
      const amountOctas = Math.round((post.unlock_price_apt as number) * 1e8)

      const txResponse = await signAndSubmitTransaction({
        data: {
          function: '0x1::aptos_account::transfer',
          typeArguments: [],
          functionArguments: [post.user?.wallet_address ?? '', amountOctas],
        },
      })

      await aptos.waitForTransaction({ transactionHash: txResponse.hash })

      const res = await fetch(`/api/posts/${post.id}/unlock`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tx_hash: txResponse.hash }),
      })

      if (res.ok) {
        toast.success('Post unlocked!')
        setHasAccess(true)
        window.location.reload()
      } else {
        const data = await res.json()
        throw new Error(data.error || 'Unlock failed')
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Unlock failed')
    } finally {
      setUnlocking(false)
    }
  }

  const handleSave = async () => {
    try {
      const response = await fetch(`/api/posts/${post.id}/save`, { method: 'POST' })
      if (response.ok) {
        setIsSaved(prev => !prev)
      }
    } catch (error) {
      console.error('Error toggling save:', error)
    }
  }

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/post/${post.id}`)
      toast.success('Link copied')
    } catch {
      // ignore
    }
  }

  return (
    <>
      <article className="rounded-2xl bg-[#181818] border border-[#252525] overflow-hidden">
        {/* Media — top of card */}
        {!hasAccess ? (
          <PaywallOverlay
            creatorId={post.user_id}
            creatorName={post.user?.display_name || post.user?.username}
            monthlyPriceApt={creatorSettings?.monthly_price_apt ?? 0}
            unlockPriceApt={post.unlock_price_apt}
            onSubscribe={() => void handleSubscribeClick()}
            onUnlock={() => void handleUnlock()}
          />
        ) : (
          <Link href={`/post/${post.id}`}>
            <div
              className="relative w-full bg-black overflow-hidden cursor-pointer"
              style={{ maxHeight: '480px' }}
              onDoubleClick={handleDoubleTap}
            >
              {post.file_type === 'image' ? (
                <img
                  src={post.shelby_file_url}
                  alt={post.caption || 'Post image'}
                  className="w-full object-cover"
                  style={{ maxHeight: '480px' }}
                  loading="lazy"
                  decoding="async"
                  onError={(e) => { e.currentTarget.src = '/placeholder-image.svg' }}
                />
              ) : (
                <video
                  src={post.shelby_file_url}
                  controls
                  className="w-full object-cover"
                  style={{ maxHeight: '480px' }}
                  preload="metadata"
                />
              )}

              {showTapHeart && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <div className="animate-[tapHeart_260ms_ease-out_forwards] text-pink-400 drop-shadow-[0_0_30px_rgba(244,114,182,0.9)]">
                    <svg className="w-20 h-20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d="M4.318 6.318a4.5 4.5 0 0 0 0 6.364L12 20.364l7.682-7.682a4.5 4.5 0 0 0-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 0 0-6.364 0Z" />
                    </svg>
                  </div>
                </div>
              )}
            </div>
          </Link>
        )}

        {/* Creator row */}
        <div className="px-3 pt-3 pb-1 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Link href={`/profile/${post.user_id}`} className="flex-shrink-0">
              <div className="w-8 h-8 bg-gradient-to-br from-pink-500 to-fuchsia-500 rounded-full flex items-center justify-center overflow-hidden">
                {post.user?.avatar_url ? (
                  <img
                    src={post.user.avatar_url}
                    alt={post.user.display_name || post.user.username}
                    className="w-full h-full rounded-full object-cover"
                  />
                ) : (
                  <span className="text-xs text-white font-semibold">
                    {(post.user?.display_name || post.user?.username || 'U')[0].toUpperCase()}
                  </span>
                )}
              </div>
            </Link>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <Link href={`/profile/${post.user_id}`}>
                  <span className="font-semibold text-sm text-gray-100 hover:underline truncate">
                    {post.user?.display_name || post.user?.username || 'Unknown'}
                  </span>
                </Link>
                {post.user?.role === 'creator' && (
                  <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-medium bg-gradient-to-r from-pink-500 to-fuchsia-500 text-white flex-shrink-0">
                    Creator
                  </span>
                )}
              </div>
              <p className="text-[11px] text-[#666]">{formatDate(post.created_at)}</p>
            </div>
          </div>
          <button className="w-7 h-7 rounded-full hover:bg-[#2d2d2d] flex items-center justify-center transition-colors flex-shrink-0">
            <IconDots className="w-4 h-4 text-[#666]" />
          </button>
        </div>

        {/* Caption — 2-line truncate */}
        {post.caption && (
          <div className="px-3 pb-2">
            <p className="text-[#bbb] text-[13px] leading-snug line-clamp-2">
              {post.caption}
            </p>
          </div>
        )}

        {/* Icon action bar */}
        <div className="px-3 pb-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {/* Like */}
            <button
              onClick={() => void handleLike()}
              disabled={!hasAccess}
              className={`flex items-center gap-1 transition-colors disabled:opacity-40 ${
                isLiked ? 'text-pink-500' : 'text-[#666] hover:text-gray-300'
              }`}
            >
              <IconHeart filled={isLiked} className="w-5 h-5" />
              {likesCount > 0 && <span className="text-xs font-medium">{likesCount}</span>}
            </button>

            {/* Comment */}
            <Link
              href={`/post/${post.id}`}
              className="flex items-center gap-1 text-[#666] hover:text-gray-300 transition-colors"
            >
              <IconComment className="w-5 h-5" />
              {(post.comments_count ?? 0) > 0 && (
                <span className="text-xs font-medium">{post.comments_count}</span>
              )}
            </Link>

            {/* Share */}
            <button
              onClick={() => void handleShare()}
              className="flex items-center gap-1 text-[#666] hover:text-gray-300 transition-colors"
            >
              <IconShare className="w-5 h-5" />
            </button>

            {/* Save */}
            <button
              onClick={() => void handleSave()}
              className={`flex items-center gap-1 transition-colors ${
                isSaved ? 'text-sky-400' : 'text-[#666] hover:text-gray-300'
              }`}
            >
              <IconBookmark filled={isSaved} className="w-5 h-5" />
            </button>

            {/* Tip */}
            {hasAccess && post.user?.role === 'creator' && post.user?.wallet_address && (
              <TipButton
                postId={post.id}
                creatorWalletAddress={post.user.wallet_address}
              />
            )}
          </div>

          {/* Subscribe / Unlock pill — right side */}
          {!hasAccess && (
            <button
              onClick={() => void handleSubscribeClick()}
              className="px-3 py-1.5 rounded-full bg-gradient-to-r from-pink-500 to-fuchsia-500 text-white text-xs font-semibold hover:brightness-110 transition"
            >
              Subscribe
            </button>
          )}
          {post.is_premium && hasAccess && (
            <span className="px-2 py-1 rounded-full text-[10px] font-medium bg-yellow-900/30 text-yellow-400">
              ✦ Premium
            </span>
          )}
        </div>
      </article>

      {showSubscribeModal && post.user && (
        <SubscribeModal
          creator={post.user}
          settings={creatorSettings}
          onClose={() => setShowSubscribeModal(false)}
          onSubscribed={() => {
            setHasAccess(true)
            window.location.reload()
          }}
        />
      )}
    </>
  )
}

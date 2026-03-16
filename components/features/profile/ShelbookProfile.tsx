'use client'

import { useState, useEffect, useMemo } from 'react'
import { User, Post } from '@/types'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import CreatePostModal from '@/components/features/post/CreatePostModal'
import ProfileEditModal from '@/components/features/profile/ProfileEditModal'

interface ShelbookProfileProps {
  userId: string
  currentUserId?: string
  currentWalletAddress?: string
}

function IconEdit(props: { className?: string }) {
  return (
    <svg className={props.className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z" />
    </svg>
  )
}

function IconVerified(props: { className?: string }) {
  return (
    <svg className={props.className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm-2 16l-4-4 1.41-1.41L10 14.17l6.59-6.59L18 9l-8 8z" />
    </svg>
  )
}

function IconPlus(props: { className?: string }) {
  return (
    <svg className={props.className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z" />
    </svg>
  )
}

function IconGrid(props: { className?: string }) {
  return (
    <svg className={props.className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M4 5v5h5V5H4zm0 6v5h5v-5H4zm6-6v5h5V5h-5zm0 6v5h5v-5h-5zm6-6v5h5V5h-5zm0 6v5h5v-5h-5zM4 17v5h5v-5H4zm6 0v5h5v-5h-5zm6 0v5h5v-5h-5z" />
    </svg>
  )
}

function IconLock(props: { className?: string }) {
  return (
    <svg className={props.className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z" />
    </svg>
  )
}

type ProfileTab = 'posts' | 'media' | 'locked'

export default function ShelbookProfile({ userId, currentUserId, currentWalletAddress }: ShelbookProfileProps) {
  const router = useRouter()
  const [user, setUser] = useState<User | null>(null)
  const [posts, setPosts] = useState<Post[]>([])
  const [isFollowing, setIsFollowing] = useState(false)
  const [followersCount, setFollowersCount] = useState(0)
  const [followingCount, setFollowingCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)
  const [walletAddress, setWalletAddress] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<ProfileTab>('posts')

  const isOwnProfile = useMemo(() => {
    const directWalletMatch = currentWalletAddress && userId === currentWalletAddress
    const uuidMatch = userId === currentUserId
    const apiFetchedMatch = walletAddress && currentWalletAddress && walletAddress === currentWalletAddress
    return directWalletMatch || uuidMatch || apiFetchedMatch
  }, [userId, currentUserId, currentWalletAddress, walletAddress])

  useEffect(() => {
    fetchProfile()
    fetchPosts()
    fetchFollowStatus()
  }, [userId])

  const fetchProfile = async () => {
    try {
      const response = await fetch(`/api/users/${userId}`)
      const data = await response.json()
      if (data.user) {
        setUser(data.user)
        setFollowersCount(data.followersCount || 0)
        setFollowingCount(data.followingCount || 0)
      } else if (data.walletAddress) {
        setWalletAddress(data.walletAddress)
        setUser(null)
      }
    } catch (error) {
      console.error('Error fetching profile:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchPosts = async () => {
    try {
      const response = await fetch(`/api/posts?userId=${userId}`)
      if (!response.ok) return
      const data = await response.json()
      setPosts(data.posts || [])
    } catch (error) {
      console.error('Error fetching posts:', error)
    }
  }

  const fetchFollowStatus = async () => {
    if (isOwnProfile || !user) return
    try {
      const response = await fetch(`/api/users/${userId}/follow`)
      if (response.ok) {
        const data = await response.json()
        setIsFollowing(data.isFollowing || false)
      }
    } catch (error) {
      console.error('Error fetching follow status:', error)
    }
  }

  const handleFollow = async () => {
    try {
      const response = await fetch(`/api/users/${userId}/follow`, {
        method: isFollowing ? 'DELETE' : 'POST',
      })
      if (response.ok) {
        setIsFollowing(!isFollowing)
        setFollowersCount(prev => isFollowing ? prev - 1 : prev + 1)
      }
    } catch (error) {
      console.error('Error toggling follow:', error)
    }
  }

  const handleMessage = async () => {
    if (!user) return
    try {
      const res = await fetch('/api/conversations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ recipientId: user.id }),
      })
      if (res.ok) {
        router.push(`/messages?with=${user.id}`)
      }
    } catch (error) {
      console.error('Error opening DM:', error)
    }
  }

  const handleSaveProfile = async (data: { display_name: string; bio: string; avatar_url: string }) => {
    try {
      const response = await fetch(`/api/users/${userId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || 'Failed to update profile')
      setUser(result.user)
      setWalletAddress(result.user.wallet_address)
      setIsEditModalOpen(false)
      await fetchProfile()
    } catch (error) {
      console.error('Error updating profile:', error)
      alert(error instanceof Error ? error.message : 'Failed to update profile')
    }
  }

  if (loading) {
    return (
      <div className="flex flex-col justify-center items-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-pink-500 border-t-transparent" />
        <p className="mt-4 text-[#888]">Loading profile...</p>
      </div>
    )
  }

  const isDefinitelyOwnProfile = userId === currentUserId ||
    (currentWalletAddress && userId === currentWalletAddress) ||
    (walletAddress && currentWalletAddress && walletAddress === currentWalletAddress)

  if (!user && isDefinitelyOwnProfile) {
    return (
      <>
        <div className="max-w-[600px] mx-auto px-4 py-12">
          <div className="rounded-2xl border border-[#2d2d2d] bg-[#1a1a1a] p-8 text-center">
            <div className="w-24 h-24 rounded-full bg-gradient-to-br from-pink-500 to-purple-600 flex items-center justify-center text-white font-bold text-3xl mx-auto mb-4">
              {(walletAddress || userId).slice(2, 4).toUpperCase()}
            </div>
            <h1 className="text-2xl font-bold text-white mb-2">Welcome to ShelbyFans!</h1>
            <p className="text-[#888] mb-6">Set up your creator profile to start earning</p>
            <button
              onClick={() => setIsEditModalOpen(true)}
              className="px-6 py-3 bg-gradient-to-r from-pink-500 to-purple-600 text-white font-semibold rounded-xl hover:brightness-110 transition-all"
            >
              Set Up Profile
            </button>
          </div>
        </div>
        <ProfileEditModal
          isOpen={isEditModalOpen}
          onClose={() => setIsEditModalOpen(false)}
          onSave={handleSaveProfile}
          initialData={{}}
        />
      </>
    )
  }

  const displayUser = user || {
    id: userId,
    wallet_address: walletAddress || userId,
    username: `user_${userId.slice(0, 8)}`,
    display_name: undefined,
    avatar_url: undefined,
    bio: undefined,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }

  const tabs: { key: ProfileTab; label: string; icon: React.ReactNode }[] = [
    { key: 'posts', label: 'Posts', icon: <IconGrid className="w-4 h-4" /> },
    { key: 'media', label: 'Media', icon: <IconGrid className="w-4 h-4" /> },
    { key: 'locked', label: 'Locked', icon: <IconLock className="w-4 h-4" /> },
  ]

  return (
    <>
      <div className="max-w-[900px] mx-auto">

        {/* Banner + Avatar */}
        <div className="relative">
          {/* Cover Photo */}
          <div className="h-52 bg-gradient-to-br from-pink-600 via-purple-700 to-indigo-800 rounded-b-none overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />
          </div>

          {/* Avatar */}
          <div className="absolute left-6 -bottom-14">
            <div className="w-28 h-28 rounded-full border-4 border-[#0f0f0f] bg-gradient-to-br from-pink-500 to-purple-600 flex items-center justify-center overflow-hidden shadow-xl">
              {displayUser.avatar_url ? (
                <img
                  src={displayUser.avatar_url}
                  alt={displayUser.display_name || displayUser.username}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-4xl font-bold text-white">
                  {(displayUser.display_name || displayUser.username || displayUser.wallet_address.slice(2, 4))[0].toUpperCase()}
                </span>
              )}
            </div>
          </div>

          {/* Action Buttons (top right) */}
          <div className="absolute right-4 bottom-3 flex gap-2">
            {isOwnProfile ? (
              <button
                onClick={() => setIsEditModalOpen(true)}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#1a1a1a] border border-[#2d2d2d] text-white font-semibold text-sm hover:bg-[#222] transition-colors"
              >
                <IconEdit className="w-4 h-4" />
                Edit Profile
              </button>
            ) : (
              <div className="flex gap-2">
                <button
                  onClick={handleFollow}
                  className={`px-5 py-2 rounded-xl font-semibold text-sm transition-all ${
                    isFollowing
                      ? 'bg-[#1a1a1a] border border-[#2d2d2d] text-white hover:bg-[#222]'
                      : 'bg-gradient-to-r from-pink-500 to-purple-600 text-white hover:brightness-110 shadow-lg shadow-pink-500/25'
                  }`}
                >
                  {isFollowing ? 'Following' : 'Subscribe'}
                </button>
                <button
                  onClick={() => void handleMessage()}
                  className="px-5 py-2 rounded-xl bg-[#1a1a1a] border border-[#2d2d2d] text-white font-semibold text-sm hover:bg-[#222] transition-colors"
                >
                  Message
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Profile Info */}
        <div className="mt-16 px-6 pb-4">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold text-white">
                  {displayUser.display_name || displayUser.username || `User ${displayUser.wallet_address.slice(0, 8)}`}
                </h1>
                <IconVerified className="w-5 h-5 text-pink-400" />
              </div>
              <p className="text-[#888] text-sm mt-0.5">
                @{displayUser.username || displayUser.wallet_address.slice(2, 10)}
              </p>
              {displayUser.bio && (
                <p className="text-gray-300 text-sm mt-2 max-w-md">{displayUser.bio}</p>
              )}
            </div>

            {/* Creator Stats */}
            <div className="flex gap-6 sm:gap-8 mt-2 sm:mt-0">
              <div className="text-center">
                <p className="text-lg font-bold text-white">{posts.length}</p>
                <p className="text-xs text-[#888]">Posts</p>
              </div>
              <div className="text-center">
                <p className="text-lg font-bold text-white">{followersCount.toLocaleString()}</p>
                <p className="text-xs text-[#888]">Fans</p>
              </div>
              <div className="text-center">
                <p className="text-lg font-bold text-white">{followingCount.toLocaleString()}</p>
                <p className="text-xs text-[#888]">Following</p>
              </div>
            </div>
          </div>

          {/* Subscription Price Banner (for non-own profiles) */}
          {!isOwnProfile && (
            <div className="mt-4 p-3 rounded-xl bg-gradient-to-r from-pink-500/10 to-purple-500/10 border border-pink-500/20 flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-white">Subscribe to see all content</p>
                <p className="text-xs text-[#888]">Unlock exclusive posts and media</p>
              </div>
              <button
                onClick={handleFollow}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-pink-500 to-purple-600 text-white font-semibold text-sm hover:brightness-110 transition-all whitespace-nowrap"
              >
                $9.99 / mo
              </button>
            </div>
          )}

          {/* Own profile quick post */}
          {isOwnProfile && (
            <button
              onClick={() => setIsModalOpen(true)}
              className="mt-4 w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-[#1a1a1a] border border-[#2d2d2d] hover:bg-[#222] transition-colors"
            >
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-pink-500 to-purple-600 flex items-center justify-center text-white font-semibold text-sm flex-shrink-0">
                <IconPlus className="w-5 h-5" />
              </div>
              <span className="text-[#666] text-sm">Share something new with your fans...</span>
            </button>
          )}
        </div>

        {/* Tabs */}
        <div className="border-t border-[#2d2d2d] mx-0">
          <div className="flex px-6">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`flex items-center gap-1.5 px-4 py-3 text-sm font-semibold border-b-2 transition-colors mr-2 ${
                  activeTab === tab.key
                    ? 'border-pink-500 text-pink-400'
                    : 'border-transparent text-[#666] hover:text-gray-300'
                }`}
              >
                {tab.icon}
                {tab.label}
                {tab.key === 'locked' && (
                  <span className="ml-1 px-1.5 py-0.5 rounded bg-pink-500/20 text-pink-400 text-[10px] font-bold">PRO</span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Posts Grid */}
        <div className="mt-1 pb-8">
          {activeTab === 'locked' ? (
            <div className="flex flex-col items-center py-16 px-4 text-center">
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-pink-500/20 to-purple-500/20 border border-pink-500/30 flex items-center justify-center mb-4">
                <IconLock className="w-8 h-8 text-pink-400" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2">Exclusive Content</h3>
              <p className="text-[#888] text-sm max-w-sm mb-4">
                Subscribe to unlock all exclusive posts, behind-the-scenes, and more.
              </p>
              {!isOwnProfile && (
                <button
                  onClick={handleFollow}
                  className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-pink-500 to-purple-600 text-white font-semibold hover:brightness-110 transition-all"
                >
                  Subscribe for $9.99/mo
                </button>
              )}
            </div>
          ) : posts.length > 0 ? (
            <div className="grid grid-cols-3 gap-0.5 px-0">
              {posts.map((post) => (
                <Link
                  key={post.id}
                  href={`/post/${post.id}`}
                  className="group relative aspect-square overflow-hidden bg-[#1a1a1a]"
                >
                  {post.file_type === 'image' ? (
                    <img
                      src={post.shelby_file_url}
                      alt={post.caption || 'Post'}
                      className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-105"
                    />
                  ) : (
                    <video
                      src={post.shelby_file_url}
                      className="w-full h-full object-cover"
                      muted
                    />
                  )}
                  {/* Hover overlay */}
                  <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <div className="flex items-center gap-4 text-white font-semibold">
                      <span className="flex items-center gap-1 text-sm">
                        <svg className="w-5 h-5" fill="white" viewBox="0 0 24 24">
                          <path d="M4.318 6.318a4.5 4.5 0 0 0 0 6.364L12 20.364l7.682-7.682a4.5 4.5 0 0 0-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 0 0-6.364 0Z" />
                        </svg>
                        {post.likes_count || 0}
                      </span>
                      <span className="flex items-center gap-1 text-sm">
                        <svg className="w-5 h-5" fill="white" viewBox="0 0 24 24">
                          <path d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                        </svg>
                        {post.comments_count || 0}
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center py-16 px-4 text-center">
              <div className="w-16 h-16 rounded-full bg-[#1a1a1a] border border-[#2d2d2d] flex items-center justify-center mb-4">
                <IconGrid className="w-8 h-8 text-[#444]" />
              </div>
              <p className="text-[#888] text-sm">No posts yet</p>
              {isOwnProfile && (
                <button
                  onClick={() => setIsModalOpen(true)}
                  className="mt-4 px-6 py-2.5 rounded-xl bg-gradient-to-r from-pink-500 to-purple-600 text-white font-semibold hover:brightness-110 transition-all"
                >
                  Create your first post
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {isOwnProfile && (
        <>
          <CreatePostModal
            isOpen={isModalOpen}
            onClose={() => setIsModalOpen(false)}
            onSuccess={() => {
              setIsModalOpen(false)
              fetchPosts()
            }}
          />
          <ProfileEditModal
            isOpen={isEditModalOpen}
            onClose={() => setIsEditModalOpen(false)}
            onSave={handleSaveProfile}
            initialData={{
              display_name: displayUser?.display_name,
              bio: displayUser?.bio,
              avatar_url: displayUser?.avatar_url,
            }}
          />
        </>
      )}
    </>
  )
}

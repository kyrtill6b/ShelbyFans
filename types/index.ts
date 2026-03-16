// User types
export interface User {
  id: string
  wallet_address: string
  username?: string
  display_name?: string
  avatar_url?: string
  bio?: string
  role?: 'fan' | 'creator'
  created_at: string
  updated_at: string
}

// Post types
export interface Post {
  id: string
  user_id: string
  shelby_file_id: string
  shelby_file_url: string
  file_type: 'image' | 'video'
  /**
   * Media intrinsic size (px). IG/FB always keep an intrinsic aspect-ratio to avoid stretching
   * and to prevent layout shift while media is loading.
   */
  media_width?: number
  media_height?: number
  caption?: string
  is_premium?: boolean
  unlock_price_apt?: number | null
  /** Populated when paywall check determines access is denied */
  access?: boolean
  created_at: string
  updated_at: string
  user?: User
  likes_count?: number
  comments_count?: number
  is_liked?: boolean
  is_saved?: boolean
  tips_total?: number
}

// Like types
export interface Like {
  id: string
  post_id: string
  user_id: string
  created_at: string
}

// Comment types
export interface Comment {
  id: string
  post_id: string
  user_id: string
  content: string
  created_at: string
  updated_at: string
  user?: User
}

// Follow types
export interface Follow {
  id: string
  follower_id: string
  following_id: string
  created_at: string
}

// Auth types
export interface AuthSession {
  walletAddress: string
  authenticated: boolean
  expiresAt?: number
}

// Upload types
export interface UploadResponse {
  file_id: string
  file_url: string
  file_type: 'image' | 'video'
  metadata?: Record<string, unknown>
}

// Creator types
export interface CreatorSettings {
  id: string
  user_id: string
  monthly_price_apt: number
  banner_url?: string
  tagline?: string
  created_at: string
  updated_at: string
}

export interface CreatorProfile {
  user: User
  settings: CreatorSettings | null
  subscribersCount: number
  postsCount: number
  isSubscribed?: boolean
  followersCount: number
  followingCount: number
}

// Subscription types
export interface Subscription {
  id: string
  subscriber_id: string
  creator_id: string
  status: 'active' | 'expired' | 'cancelled'
  started_at: string
  expires_at?: string
  tx_hash?: string
  amount_apt?: number
  created_at: string
  updated_at: string
}

// Story types
export interface Story {
  id: string
  user_id: string
  shelby_file_id: string
  shelby_file_url: string
  file_type: 'image' | 'video'
  caption?: string
  media_width?: number
  media_height?: number
  expires_at: string
  created_at: string
  updated_at: string
  user?: User
}

// Tip types
export interface Tip {
  id: string
  post_id: string
  tipper_id: string
  creator_id: string
  amount_apt: number
  tx_hash: string
  created_at: string
}

// Conversation types
export interface Conversation {
  id: string
  participant_a: string
  participant_b: string
  last_message_at?: string
  created_at: string
  other_user?: User
  last_message?: string
  unread_count?: number
}

export interface Message {
  id: string
  conversation_id: string
  sender_id: string
  content: string
  is_read: boolean
  created_at: string
  sender?: User
}

// Dashboard types
export interface DashboardStats {
  totalEarningsApt: number
  subscribersCount: number
  totalPosts: number
  totalLikes: number
  totalTipsApt: number
  recentSubscribers: Array<{
    id: string
    subscriber: User
    started_at: string
    expires_at?: string
    amount_apt?: number
  }>
}

'use client'

import Link from 'next/link'

interface PaywallOverlayProps {
  creatorId: string
  creatorName?: string
  monthlyPriceApt?: number
  unlockPriceApt?: number | null
  onSubscribe?: () => void
  onUnlock?: () => void
}

export default function PaywallOverlay({
  creatorId,
  creatorName,
  monthlyPriceApt,
  unlockPriceApt,
  onSubscribe,
  onUnlock,
}: PaywallOverlayProps) {
  return (
    <div className="relative w-full bg-black overflow-hidden rounded-b-none" style={{ minHeight: '280px' }}>
      {/* Blurred placeholder background */}
      <div className="absolute inset-0 bg-gradient-to-br from-pink-900/60 via-purple-900/60 to-indigo-900/60 backdrop-blur-xl flex flex-col items-center justify-center gap-4 px-6 text-center">
        {/* Lock icon */}
        <div className="w-14 h-14 rounded-full bg-white/10 border border-white/20 flex items-center justify-center mb-1">
          <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
            <path d="M7 11V7a5 5 0 0 1 10 0v4" strokeLinecap="round" />
          </svg>
        </div>

        <div>
          <p className="text-white font-semibold text-base">Premium Content</p>
          {creatorName && (
            <p className="text-white/70 text-sm mt-0.5">
              by {creatorName}
            </p>
          )}
        </div>

        <div className="flex flex-col sm:flex-row gap-3 w-full max-w-xs">
          {/* Subscribe CTA */}
          {monthlyPriceApt !== undefined && (
            <button
              onClick={onSubscribe}
              className="flex-1 rounded-full bg-gradient-to-r from-pink-500 to-fuchsia-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg hover:brightness-110 transition"
            >
              Subscribe · {monthlyPriceApt > 0 ? `${monthlyPriceApt} APT/mo` : 'Free'}
            </button>
          )}

          {/* Per-post unlock CTA */}
          {unlockPriceApt != null && unlockPriceApt > 0 && (
            <button
              onClick={onUnlock}
              className="flex-1 rounded-full bg-white/15 border border-white/30 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/25 transition"
            >
              Unlock · {unlockPriceApt} APT
            </button>
          )}
        </div>

        <Link
          href={`/profile/${creatorId}`}
          className="text-xs text-white/50 hover:text-white/80 transition underline"
        >
          View creator profile
        </Link>
      </div>
    </div>
  )
}

'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'

type Creator = {
  id: string
  name: string
  username: string
  subscribers: string
  price: string
  gradient: string
  verified: boolean
}

function VerifiedBadge() {
  return (
    <svg className="w-4 h-4 text-blue-400 flex-shrink-0" viewBox="0 0 24 24" fill="currentColor">
      <path d="M9 16.17 4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z" />
    </svg>
  )
}

export default function ShelbookRightSidebar() {
  const [creators, setCreators] = useState<Creator[]>([])

  useEffect(() => {
    setCreators([
      { id: '1', name: 'Aria Moon', username: 'aria.moon', subscribers: '12.4K', price: '$9.99', gradient: 'from-pink-500 to-rose-600', verified: true },
      { id: '2', name: 'Kai Nexus', username: 'kai.nexus', subscribers: '8.2K', price: '$4.99', gradient: 'from-purple-500 to-indigo-600', verified: false },
      { id: '3', name: 'Neon Drift', username: 'neondrift', subscribers: '31.0K', price: '$14.99', gradient: 'from-cyan-500 to-blue-600', verified: true },
      { id: '4', name: 'Vex Sora', username: 'vexsora', subscribers: '5.7K', price: '$7.99', gradient: 'from-orange-500 to-pink-500', verified: false },
      { id: '5', name: 'Luna Dusk', username: 'lunadusk', subscribers: '19.1K', price: '$12.99', gradient: 'from-fuchsia-500 to-purple-600', verified: true },
    ])
  }, [])

  return (
    <aside className="hidden xl:block fixed right-0 top-0 w-80 h-screen overflow-y-auto px-4 py-5 scrollbar-thin border-l border-[#2a2a2a] bg-[#0f0f0f]">

      {/* Suggested Creators */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-bold text-gray-200 uppercase tracking-widest">
            Top Creators
          </h3>
          <button className="text-xs text-pink-400 hover:text-pink-300 font-medium transition-colors">
            See all
          </button>
        </div>

        <div className="space-y-3">
          {creators.map((creator) => (
            <div
              key={creator.id}
              className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-[#1a1a1a] transition-colors group"
            >
              <div className={`w-10 h-10 rounded-full bg-gradient-to-br ${creator.gradient} flex items-center justify-center text-white font-bold text-sm flex-shrink-0`}>
                {creator.name[0]}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1">
                  <p className="text-sm font-semibold text-gray-100 truncate">
                    {creator.name}
                  </p>
                  {creator.verified && <VerifiedBadge />}
                </div>
                <p className="text-xs text-[#666]">
                  {creator.subscribers} fans · {creator.price}/mo
                </p>
              </div>
              <button className="flex-shrink-0 px-3 py-1.5 text-xs font-semibold rounded-full bg-gradient-to-r from-pink-500 to-purple-600 text-white hover:brightness-110 transition-all opacity-0 group-hover:opacity-100">
                Sub
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="my-5 border-t border-[#2a2a2a]" />

      {/* Trending Tags */}
      <div>
        <h3 className="text-sm font-bold text-gray-200 uppercase tracking-widest mb-4">
          Trending
        </h3>
        <div className="flex flex-wrap gap-2">
          {['#web3', '#nft', '#creator', '#aptos', '#crypto', '#art', '#exclusive', '#shelby'].map((tag) => (
            <button
              key={tag}
              className="px-3 py-1.5 rounded-full text-xs font-medium bg-[#1a1a1a] border border-[#2a2a2a] text-[#888] hover:border-pink-500/50 hover:text-pink-400 transition-colors"
            >
              {tag}
            </button>
          ))}
        </div>
      </div>

      <div className="my-5 border-t border-[#2a2a2a]" />

      {/* Platform Banner */}
      <div className="rounded-xl overflow-hidden border border-[#2a2a2a] bg-gradient-to-br from-pink-500/10 to-purple-500/5 p-4">
        <p className="text-sm font-semibold text-gray-100 mb-1">Become a Creator</p>
        <p className="text-xs text-[#888] mb-3">
          Share exclusive content and earn from your fans on-chain.
        </p>
        <Link
          href={'/settings/creator' as any}
          className="inline-block w-full text-center px-4 py-2 rounded-xl text-sm font-semibold bg-gradient-to-r from-pink-500 to-purple-600 text-white hover:brightness-110 transition-all"
        >
          Get Started
        </Link>
      </div>
    </aside>
  )
}

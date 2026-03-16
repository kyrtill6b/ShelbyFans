'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'

type Creator = {
  id: string
  name: string
  username: string
  subscribers: string
  price: string
  avatar: string
  verified: boolean
}

function VerifiedBadge() {
  return (
    <svg className="w-3.5 h-3.5 text-blue-400 flex-shrink-0" viewBox="0 0 24 24" fill="currentColor">
      <path d="M9 16.17 4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z" />
    </svg>
  )
}

const TAGS = ['#web3', '#nft', '#creator', '#aptos', '#crypto', '#art', '#exclusive', '#shelby']

const ALL_CREATORS: Creator[] = [
  { id: '1',  name: 'Aria Moon',     username: 'aria.moon',    subscribers: '42.1K', price: '$9.99',  avatar: 'https://i.pravatar.cc/150?img=1',  verified: true  },
  { id: '2',  name: 'Kai Nexus',     username: 'kai.nexus',    subscribers: '18.2K', price: '$4.99',  avatar: 'https://i.pravatar.cc/150?img=8',  verified: false },
  { id: '3',  name: 'Neon Drift',    username: 'neondrift',    subscribers: '61.0K', price: '$14.99', avatar: 'https://i.pravatar.cc/150?img=5',  verified: true  },
  { id: '4',  name: 'Vex Sora',      username: 'vexsora',      subscribers: '9.7K',  price: '$7.99',  avatar: 'https://i.pravatar.cc/150?img=47', verified: false },
  { id: '5',  name: 'Luna Dusk',     username: 'lunadusk',     subscribers: '29.1K', price: '$12.99', avatar: 'https://i.pravatar.cc/150?img=44', verified: true  },
  { id: '6',  name: 'Emma Rose',     username: 'emma.rose',    subscribers: '55.8K', price: '$11.99', avatar: 'https://i.pravatar.cc/150?img=2',  verified: true  },
  { id: '7',  name: 'Sophia Lane',   username: 'sophia.lane',  subscribers: '14.3K', price: '$6.99',  avatar: 'https://i.pravatar.cc/150?img=3',  verified: false },
  { id: '8',  name: 'Isabella Cruz', username: 'isa.cruz',     subscribers: '37.6K', price: '$9.99',  avatar: 'https://i.pravatar.cc/150?img=4',  verified: true  },
  { id: '9',  name: 'Mia Sterling',  username: 'mia.sterling', subscribers: '22.4K', price: '$8.99',  avatar: 'https://i.pravatar.cc/150?img=6',  verified: true  },
  { id: '10', name: 'Olivia Hart',   username: 'olivia.hart',  subscribers: '48.9K', price: '$15.99', avatar: 'https://i.pravatar.cc/150?img=7',  verified: true  },
  { id: '11', name: 'Zara Blake',    username: 'zara.blake',   subscribers: '11.2K', price: '$5.99',  avatar: 'https://i.pravatar.cc/150?img=9',  verified: false },
  { id: '12', name: 'Nova Rivera',   username: 'nova.rivera',  subscribers: '33.7K', price: '$13.99', avatar: 'https://i.pravatar.cc/150?img=10', verified: true  },
  { id: '13', name: 'Stella Fox',    username: 'stella.fox',   subscribers: '26.5K', price: '$10.99', avatar: 'https://i.pravatar.cc/150?img=32', verified: false },
  { id: '14', name: 'Jade Monroe',   username: 'jade.monroe',  subscribers: '71.3K', price: '$19.99', avatar: 'https://i.pravatar.cc/150?img=49', verified: true  },
  { id: '15', name: 'River Storm',   username: 'riverstorm',   subscribers: '8.8K',  price: '$4.99',  avatar: 'https://i.pravatar.cc/150?img=12', verified: false },
  { id: '16', name: 'Phoenix Ray',   username: 'phoenix.ray',  subscribers: '19.5K', price: '$7.99',  avatar: 'https://i.pravatar.cc/150?img=11', verified: true  },
  { id: '17', name: 'Dakota Skye',   username: 'dakota.skye',  subscribers: '44.0K', price: '$16.99', avatar: 'https://i.pravatar.cc/150?img=33', verified: true  },
  { id: '18', name: 'Cleo Vance',    username: 'cleo.vance',   subscribers: '16.1K', price: '$8.99',  avatar: 'https://i.pravatar.cc/150?img=48', verified: false },
]

export default function DiscoveryPanel() {
  const [creators, setCreators] = useState<Creator[]>([])
  const [showAll, setShowAll] = useState(false)

  useEffect(() => {
    setCreators(ALL_CREATORS)
  }, [])

  return (
    <div className="space-y-5">
      {/* Top Creators */}
      <div className="rounded-2xl bg-[#181818] border border-[#252525] p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest">Top Creators</h3>
          <button
            onClick={() => setShowAll(v => !v)}
            className="text-xs text-pink-400 hover:text-pink-300 font-medium transition-colors"
          >
            {showAll ? 'Show less' : 'See all'}
          </button>
        </div>
        <div className="space-y-2.5">
          {(showAll ? creators : creators.slice(0, 5)).map((creator) => (
            <div
              key={creator.id}
              className="flex items-center gap-2.5 p-2 rounded-xl hover:bg-[#1f1f1f] transition-colors group"
            >
              <img
                src={creator.avatar}
                alt={creator.name}
                className="w-9 h-9 rounded-full object-cover flex-shrink-0 ring-2 ring-[#252525]"
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1">
                  <p className="text-sm font-semibold text-gray-100 truncate">{creator.name}</p>
                  {creator.verified && <VerifiedBadge />}
                </div>
                <p className="text-xs text-[#666]">{creator.subscribers} fans · {creator.price}/mo</p>
              </div>
              <button className="flex-shrink-0 px-2.5 py-1 text-xs font-semibold rounded-full bg-gradient-to-r from-pink-500 to-purple-600 text-white hover:brightness-110 transition-all opacity-0 group-hover:opacity-100">
                Sub
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Trending Tags */}
      <div className="rounded-2xl bg-[#181818] border border-[#252525] p-4">
        <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Trending</h3>
        <div className="flex flex-wrap gap-2">
          {TAGS.map((tag) => (
            <button
              key={tag}
              className="px-3 py-1.5 rounded-full text-xs font-medium bg-[#1f1f1f] border border-[#2a2a2a] text-[#888] hover:border-pink-500/50 hover:text-pink-400 transition-colors"
            >
              {tag}
            </button>
          ))}
        </div>
      </div>

      {/* Become a Creator banner */}
      <div className="rounded-2xl overflow-hidden border border-[#252525] bg-gradient-to-br from-pink-500/10 to-purple-500/5 p-4">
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
    </div>
  )
}

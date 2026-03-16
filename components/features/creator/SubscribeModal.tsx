'use client'

import { useState } from 'react'
import { useWallet } from '@aptos-labs/wallet-adapter-react'
import { toast } from 'sonner'
import { getAptosClient } from '@/utils/client'
import type { CreatorSettings, User } from '@/types'

interface SubscribeModalProps {
  creator: User
  settings: CreatorSettings | null
  onClose: () => void
  onSubscribed: () => void
}

export default function SubscribeModal({ creator, settings, onClose, onSubscribed }: SubscribeModalProps) {
  const { account, signAndSubmitTransaction } = useWallet()
  const [submitting, setSubmitting] = useState(false)

  const priceApt = settings?.monthly_price_apt ?? 0
  const isFree = priceApt === 0

  const handleSubscribe = async () => {
    if (!account) {
      toast.error('Connect your wallet first')
      return
    }
    if (submitting) return
    setSubmitting(true)

    try {
      let txHash: string | null = null

      if (!isFree) {
        const aptos = getAptosClient()
        const amountOctas = Math.round(priceApt * 1e8)

        const txResponse = await signAndSubmitTransaction({
          data: {
            function: '0x1::aptos_account::transfer',
            typeArguments: [],
            functionArguments: [creator.wallet_address, amountOctas],
          },
        })

        await aptos.waitForTransaction({ transactionHash: txResponse.hash })
        txHash = txResponse.hash
      }

      // Register subscription server-side
      const res = await fetch(`/api/creators/${creator.id}/subscribe`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tx_hash: txHash ?? 'free' }),
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || 'Subscription failed')
      }

      toast.success(isFree ? 'Subscribed for free!' : `Subscribed for ${priceApt} APT/month!`)
      onSubscribed()
      onClose()
    } catch (err: unknown) {
      console.error('Subscribe error:', err)
      toast.error(err instanceof Error ? err.message : 'Subscription failed')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4"
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <div className="bg-white dark:bg-[#242526] rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden">
        {/* Banner / Hero */}
        <div className="h-28 bg-gradient-to-br from-pink-500 via-fuchsia-500 to-indigo-600 flex items-center justify-center relative">
          {settings?.banner_url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={settings.banner_url} alt="Creator banner" className="absolute inset-0 w-full h-full object-cover opacity-60" />
          )}
          <div className="relative flex flex-col items-center gap-2">
            <div className="w-14 h-14 rounded-full border-4 border-white overflow-hidden bg-fuchsia-700 flex items-center justify-center shadow-lg">
              {creator.avatar_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={creator.avatar_url} alt={creator.display_name} className="w-full h-full object-cover" />
              ) : (
                <span className="text-white font-bold text-xl">
                  {(creator.display_name || creator.username || 'C')[0].toUpperCase()}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="p-6">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 text-center">
            Subscribe to {creator.display_name || creator.username || 'Creator'}
          </h2>
          {settings?.tagline && (
            <p className="text-sm text-center text-gray-500 dark:text-gray-400 mt-1">{settings.tagline}</p>
          )}

          <div className="mt-5 rounded-xl border border-gray-200 dark:border-[#3e4042] bg-gray-50 dark:bg-[#3a3b3c] px-4 py-3 text-center">
            <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
              {isFree ? 'Free' : `${priceApt} APT`}
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">per month · 30-day access</p>
          </div>

          <ul className="mt-4 space-y-2 text-sm text-gray-600 dark:text-gray-400">
            <li className="flex items-center gap-2">
              <svg className="w-4 h-4 text-green-500 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 0 1 0 1.414l-8 8a1 1 0 0 1-1.414 0l-4-4a1 1 0 0 1 1.414-1.414L8 12.586l7.293-7.293a1 1 0 0 1 1.414 0Z" clipRule="evenodd" /></svg>
              Full access to all premium posts
            </li>
            <li className="flex items-center gap-2">
              <svg className="w-4 h-4 text-green-500 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 0 1 0 1.414l-8 8a1 1 0 0 1-1.414 0l-4-4a1 1 0 0 1 1.414-1.414L8 12.586l7.293-7.293a1 1 0 0 1 1.414 0Z" clipRule="evenodd" /></svg>
              Stored on-chain via Shelby Protocol
            </li>
            <li className="flex items-center gap-2">
              <svg className="w-4 h-4 text-green-500 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 0 1 0 1.414l-8 8a1 1 0 0 1-1.414 0l-4-4a1 1 0 0 1 1.414-1.414L8 12.586l7.293-7.293a1 1 0 0 1 1.414 0Z" clipRule="evenodd" /></svg>
              Cancel anytime
            </li>
          </ul>

          <button
            onClick={() => void handleSubscribe()}
            disabled={submitting || !account}
            className="mt-6 w-full rounded-full bg-gradient-to-r from-pink-500 to-fuchsia-500 py-3 text-sm font-bold text-white shadow-lg hover:brightness-110 disabled:opacity-50 transition"
          >
            {submitting ? 'Processing…' : isFree ? 'Subscribe for Free' : `Subscribe · ${priceApt} APT`}
          </button>

          {!account && (
            <p className="mt-2 text-center text-xs text-red-500">Connect your wallet to subscribe</p>
          )}

          <button
            onClick={onClose}
            className="mt-3 w-full text-center text-sm text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition"
          >
            Maybe later
          </button>
        </div>
      </div>
    </div>
  )
}

'use client'

import { useState } from 'react'
import { useWallet } from '@aptos-labs/wallet-adapter-react'
import { toast } from 'sonner'
import { getAptosClient } from '@/utils/client'
import { AccountAddress } from '@aptos-labs/ts-sdk'

interface TipButtonProps {
  postId: string
  creatorWalletAddress: string
  onTipped?: (amountApt: number) => void
}

const TIP_PRESETS = [0.1, 0.5, 1, 5]

export default function TipButton({ postId, creatorWalletAddress, onTipped }: TipButtonProps) {
  const { account, signAndSubmitTransaction } = useWallet()
  const [open, setOpen] = useState(false)
  const [amount, setAmount] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (!account) return null

  const handleTip = async (amountApt: number) => {
    if (submitting) return
    setSubmitting(true)

    try {
      const aptos = getAptosClient()
      const amountOctas = Math.round(amountApt * 1e8)

      const txResponse = await signAndSubmitTransaction({
        data: {
          function: '0x1::aptos_account::transfer',
          typeArguments: [],
          functionArguments: [creatorWalletAddress, amountOctas],
        },
      })

      await aptos.waitForTransaction({ transactionHash: txResponse.hash })

      // Record tip server-side
      const res = await fetch('/api/tips', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          post_id: postId,
          tx_hash: txResponse.hash,
          amount_apt: amountApt,
        }),
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || 'Failed to record tip')
      }

      toast.success(`Tipped ${amountApt} APT!`)
      onTipped?.(amountApt)
      setOpen(false)
      setAmount('')
    } catch (err: unknown) {
      console.error('Tip error:', err)
      toast.error(err instanceof Error ? err.message : 'Tip failed')
    } finally {
      setSubmitting(false)
    }
  }

  const handleCustomTip = () => {
    const parsed = parseFloat(amount)
    if (isNaN(parsed) || parsed <= 0) {
      toast.error('Enter a valid APT amount')
      return
    }
    void handleTip(parsed)
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-2 px-4 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-[#3a3b3c] transition-colors text-pink-500 flex-1 justify-center"
        aria-label="Tip creator"
      >
        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
          <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2Zm1.41 16.09V20h-2.67v-1.93c-1.71-.36-3.16-1.46-3.27-3.4h1.96c.1 1.05.82 1.87 2.65 1.87 1.96 0 2.4-.98 2.4-1.59 0-.83-.44-1.61-2.67-2.14-2.48-.6-4.18-1.62-4.18-3.67 0-1.72 1.39-2.84 3.11-3.21V4h2.67v1.95c1.86.45 2.79 1.86 2.85 3.39H14.3c-.05-1.11-.64-1.87-2.22-1.87-1.5 0-2.4.68-2.4 1.64 0 .84.65 1.39 2.67 1.91s4.18 1.39 4.18 3.91c-.01 1.83-1.38 2.83-3.12 3.16Z" />
        </svg>
        <span className="font-medium text-[15px]">Tip</span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4"
          onClick={(e) => { if (e.target === e.currentTarget) setOpen(false) }}
        >
          <div className="bg-white dark:bg-[#242526] rounded-2xl shadow-2xl w-full max-w-sm p-6">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-1">Send a tip</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-5">Support the creator with APT</p>

            <div className="grid grid-cols-4 gap-2 mb-4">
              {TIP_PRESETS.map(preset => (
                <button
                  key={preset}
                  onClick={() => void handleTip(preset)}
                  disabled={submitting}
                  className="rounded-xl border border-pink-300 dark:border-pink-700 py-2 text-sm font-semibold text-pink-600 dark:text-pink-400 hover:bg-pink-50 dark:hover:bg-pink-900/20 disabled:opacity-50 transition"
                >
                  {preset}
                </button>
              ))}
            </div>

            <div className="flex gap-2">
              <input
                type="number"
                min="0.01"
                step="0.01"
                placeholder="Custom APT"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="flex-1 rounded-xl border border-gray-200 dark:border-[#3e4042] bg-gray-50 dark:bg-[#3a3b3c] px-3 py-2 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-pink-400"
              />
              <button
                onClick={handleCustomTip}
                disabled={submitting || !amount}
                className="rounded-xl bg-gradient-to-r from-pink-500 to-fuchsia-500 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50 hover:brightness-110 transition"
              >
                {submitting ? '…' : 'Send'}
              </button>
            </div>

            <button
              onClick={() => setOpen(false)}
              className="mt-4 w-full text-center text-sm text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </>
  )
}

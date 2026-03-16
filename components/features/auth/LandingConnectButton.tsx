'use client'

import { useEffect, useRef } from 'react'
import { useWallet } from '@aptos-labs/wallet-adapter-react'
import { useRouter } from 'next/navigation'
import { XChainWalletSelector } from '@shelby-protocol/ui/components/x-chain-wallet-selector'

export function LandingConnectButton({ className }: { className?: string }) {
  const { account, connected } = useWallet()
  const router = useRouter()
  const didLoginRef = useRef(false)

  useEffect(() => {
    if (!connected || !account || didLoginRef.current) return

    const login = async () => {
      didLoginRef.current = true
      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ walletAddress: account.address.toString() }),
        })
        if (res.ok) {
          router.push('/feed')
        }
      } catch {
        didLoginRef.current = false
      }
    }

    login()
  }, [connected, account, router])

  return <XChainWalletSelector size="lg" className={className} />
}

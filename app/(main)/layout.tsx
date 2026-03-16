import type { ReactNode } from 'react'
import ShelbookTopNav from '@/components/shared/layout/ShelbookTopNav'
import BottomNav from '@/components/shared/layout/BottomNav'
import { WalletChangeDetector } from '@/components/features/auth/WalletChangeDetector'

export default function MainLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-[#0f0f0f]">
      {/* Wallet Change Detector - Auto re-login on wallet switch */}
      <WalletChangeDetector />

      {/* Sticky top nav */}
      <ShelbookTopNav />

      {/* Main Content - offset by top nav height */}
      <main className="pt-16 min-h-screen pb-16 md:pb-0">
        {children}
      </main>

      {/* Mobile bottom nav */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-40">
        <BottomNav />
      </div>
    </div>
  )
}

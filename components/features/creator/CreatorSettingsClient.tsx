'use client'

import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import type { CreatorSettings } from '@/types'

interface CreatorSettingsClientProps {
  userId: string
}

export default function CreatorSettingsClient({ userId }: CreatorSettingsClientProps) {
  const [settings, setSettings] = useState<CreatorSettings | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const [monthlyPrice, setMonthlyPrice] = useState('')
  const [bannerUrl, setBannerUrl] = useState('')
  const [tagline, setTagline] = useState('')

  useEffect(() => {
    fetch(`/api/creators/${userId}`)
      .then(r => r.json())
      .then((data: { settings: CreatorSettings | null }) => {
        setSettings(data.settings)
        setMonthlyPrice(String(data.settings?.monthly_price_apt ?? 0))
        setBannerUrl(data.settings?.banner_url ?? '')
        setTagline(data.settings?.tagline ?? '')
      })
      .catch(() => toast.error('Failed to load creator settings'))
      .finally(() => setLoading(false))
  }, [userId])

  const handleSave = async () => {
    setSaving(true)
    try {
      const res = await fetch(`/api/creators/${userId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          monthly_price_apt: parseFloat(monthlyPrice) || 0,
          banner_url: bannerUrl || null,
          tagline: tagline || null,
        }),
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || 'Failed to save')
      }

      const data = await res.json()
      setSettings(data.settings)
      toast.success('Creator settings saved!')
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to save settings')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-24">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-pink-500" />
      </div>
    )
  }

  return (
    <div className="max-w-xl mx-auto px-4 pt-8 pb-24 space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Creator Settings</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
          Set up your creator profile and subscription pricing
        </p>
      </div>

      {/* Status */}
      <div className="rounded-xl border border-pink-200 dark:border-pink-900/40 bg-pink-50 dark:bg-pink-900/10 px-4 py-3">
        <p className="text-sm font-medium text-pink-700 dark:text-pink-300">
          {settings
            ? '✦ You are a creator — your profile is visible to fans'
            : 'Save these settings to become a creator on ShelbyFans'}
        </p>
      </div>

      <div className="space-y-5">
        {/* Monthly price */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
            Monthly Subscription Price (APT)
          </label>
          <div className="flex items-center gap-2">
            <input
              type="number"
              min="0"
              step="0.01"
              placeholder="0"
              value={monthlyPrice}
              onChange={(e) => setMonthlyPrice(e.target.value)}
              className="flex-1 rounded-xl border border-gray-200 dark:border-[#3e4042] bg-gray-50 dark:bg-[#3a3b3c] px-3 py-2.5 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-pink-400"
            />
            <span className="text-sm text-gray-500 dark:text-gray-400 font-medium">APT / month</span>
          </div>
          <p className="mt-1 text-xs text-gray-400">Set to 0 for a free subscription tier</p>
        </div>

        {/* Tagline */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
            Tagline
          </label>
          <input
            type="text"
            placeholder="What you create..."
            value={tagline}
            onChange={(e) => setTagline(e.target.value)}
            maxLength={120}
            className="w-full rounded-xl border border-gray-200 dark:border-[#3e4042] bg-gray-50 dark:bg-[#3a3b3c] px-3 py-2.5 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-pink-400"
          />
        </div>

        {/* Banner URL */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
            Banner Image URL
          </label>
          <input
            type="url"
            placeholder="https://..."
            value={bannerUrl}
            onChange={(e) => setBannerUrl(e.target.value)}
            className="w-full rounded-xl border border-gray-200 dark:border-[#3e4042] bg-gray-50 dark:bg-[#3a3b3c] px-3 py-2.5 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-pink-400"
          />
          {bannerUrl && (
            <div className="mt-2 rounded-xl overflow-hidden h-24 bg-gray-100 dark:bg-[#3a3b3c]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={bannerUrl} alt="Banner preview" className="w-full h-full object-cover" />
            </div>
          )}
        </div>
      </div>

      <button
        onClick={() => void handleSave()}
        disabled={saving}
        className="w-full rounded-full bg-gradient-to-r from-pink-500 to-fuchsia-500 py-3 text-sm font-bold text-white shadow-lg hover:brightness-110 disabled:opacity-50 transition"
      >
        {saving ? 'Saving…' : settings ? 'Update Settings' : 'Become a Creator'}
      </button>
    </div>
  )
}

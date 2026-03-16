import { getSession } from '@/lib/features/auth'
import { redirect } from 'next/navigation'
import CreatorSettingsClient from '@/components/features/creator/CreatorSettingsClient'

export default async function CreatorSettingsPage() {
  const session = await getSession()

  if (!session) {
    redirect('/')
  }

  return (
    <div className="min-h-screen py-4">
      <CreatorSettingsClient userId={session.userId} />
    </div>
  )
}

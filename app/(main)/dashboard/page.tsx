import { getSession } from '@/lib/features/auth'
import { redirect } from 'next/navigation'
import CreatorDashboard from '@/components/features/creator/CreatorDashboard'

export default async function DashboardPage() {
  const session = await getSession()

  if (!session) {
    redirect('/')
  }

  return (
    <div className="min-h-screen py-4">
      <CreatorDashboard />
    </div>
  )
}

import { redirect } from 'next/navigation'
import { getSession } from '@/lib/features/auth'
import CollectionsGrid from '@/components/features/post/CollectionsGrid'

export default async function CollectionsPage() {
  const session = await getSession()
  if (!session) {
    redirect('/')
  }

  return (
    <div className="min-h-screen py-4">
      <div className="max-w-[1200px] mx-auto px-4">
        <header className="mb-4">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
            Collections
          </h1>
          <p className="text-gray-600 dark:text-gray-400 text-sm mt-1">
            Posts you have saved
          </p>
        </header>
        <CollectionsGrid />
      </div>
    </div>
  )
}

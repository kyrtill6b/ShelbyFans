import ExploreGrid from '@/components/features/post/ExploreGrid'
import ExploreSearch from '@/components/features/post/ExploreSearch'

export default async function ExplorePage() {
  return (
    <div className="min-h-screen py-4">
      <div className="max-w-[1200px] mx-auto px-4">
        <header className="mb-4">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
            Explore
          </h1>
          <p className="text-gray-600 dark:text-gray-400 text-sm mt-1">
            Discover amazing content from the community
          </p>
        </header>
        <ExploreSearch />
        <ExploreGrid />
      </div>
    </div>
  )
}


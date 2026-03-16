import Feed from '@/components/features/post/Feed'
import DiscoveryPanel from '@/components/shared/layout/DiscoveryPanel'

export default async function HomePage() {
  return (
    <div className="max-w-5xl mx-auto px-4 py-6">
      {/* xl: 2-col layout (feed + inline discovery panel) */}
      <div className="xl:grid xl:grid-cols-[1fr_300px] xl:gap-6">
        <Feed />
        <aside className="hidden xl:block">
          <div className="sticky top-24">
            <DiscoveryPanel />
          </div>
        </aside>
      </div>
    </div>
  )
}

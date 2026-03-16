export default function CreatorsLoading() {
  return (
    <div className="min-h-screen py-4">
      <div className="max-w-[900px] mx-auto px-4">
        <header className="mb-6">
          <div className="h-7 w-24 rounded bg-[#1a1a1a] animate-pulse" />
          <div className="h-4 w-64 rounded bg-[#1a1a1a] animate-pulse mt-2" />
        </header>
        <div className="h-10 rounded-xl bg-[#1a1a1a] animate-pulse mb-6" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="rounded-2xl bg-[#1a1a1a] animate-pulse h-52" />
          ))}
        </div>
      </div>
    </div>
  )
}

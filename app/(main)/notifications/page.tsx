import NotificationsFeed from '@/components/features/notifications/NotificationsFeed'

export const metadata = { title: 'Notifications — ShelbyFans' }

export default function NotificationsPage() {
  return (
    <div className="min-h-screen py-4">
      <div className="max-w-[680px] mx-auto px-4">
        <NotificationsFeed />
      </div>
    </div>
  )
}

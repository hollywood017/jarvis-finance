export const dynamic = 'force-dynamic'

import { getSubscriptions } from '@/lib/subscriptions'
import { SubscriptionList } from '@/components/subscriptions/SubscriptionList'

export default function SubscriptionsPage() {
  const subscriptions = getSubscriptions()
  return (
    <div className="border border-hud-border rounded p-6 bg-hud-surface">
      <SubscriptionList subscriptions={subscriptions} />
    </div>
  )
}

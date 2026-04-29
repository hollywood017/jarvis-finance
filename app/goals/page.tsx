export const dynamic = 'force-dynamic'

import { getGoals } from '@/lib/goals'
import { GoalList } from '@/components/goals/GoalList'
import { getDb } from '@/lib/db'

export default function GoalsPage() {
  const goals = getGoals()

  const db = getDb()

  const savingsData = db.prepare(`
    SELECT
      strftime('%Y-%m', date) as month,
      SUM(CASE WHEN amount < 0 THEN ABS(amount) ELSE 0 END) -
      SUM(CASE WHEN amount > 0 THEN amount ELSE 0 END) as net_saved
    FROM transactions
    WHERE date >= date('now', '-90 days')
    GROUP BY month
    ORDER BY month DESC
    LIMIT 3
  `).all() as Array<{ month: string; net_saved: number }>

  const monthlySavingsRate = savingsData.length > 0
    ? savingsData.reduce((sum, r) => sum + Math.max(0, r.net_saved), 0) / savingsData.length
    : 0

  return (
    <div className="border border-hud-border rounded p-6 bg-hud-surface">
      <GoalList goals={goals} monthlySavingsRate={monthlySavingsRate} />
    </div>
  )
}

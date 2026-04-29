export const dynamic = 'force-dynamic'

import { getBudgetsWithSpend } from '@/lib/budget'
import { BudgetList } from '@/components/budget/BudgetList'

const CURRENT_MONTH = new Date().toISOString().slice(0, 7)

export default function BudgetPage() {
  const budgets = getBudgetsWithSpend(CURRENT_MONTH)
  return (
    <div className="border border-hud-border rounded p-6 bg-hud-surface">
      <BudgetList budgets={budgets} />
    </div>
  )
}

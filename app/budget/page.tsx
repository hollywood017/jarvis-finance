export const dynamic = 'force-dynamic'

import { getBudgetsWithSpend, getNWSBreakdown } from '@/lib/budget'
import { BudgetList } from '@/components/budget/BudgetList'
import { getDb } from '@/lib/db'

const CURRENT_MONTH = new Date().toISOString().slice(0, 7)

export default function BudgetPage() {
  const budgets = getBudgetsWithSpend(CURRENT_MONTH)

  // Compute monthly income from last 90 days (Plaid: negative = inflow)
  const db = getDb()
  const today = new Date()
  const start = new Date(today.getTime() - 90 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
  const end   = today.toISOString().slice(0, 10)
  const incomeRow = db.prepare(`
    SELECT COALESCE(SUM(-amount), 0) AS total
    FROM transactions
    WHERE date BETWEEN ? AND ? AND amount < 0
  `).get(start, end) as { total: number }
  const monthly_income = incomeRow.total / 3

  const breakdown = getNWSBreakdown(CURRENT_MONTH, monthly_income)

  return (
    <div className="border border-hud-border rounded p-6 bg-hud-surface">
      <BudgetList
        budgets={budgets}
        breakdown={breakdown}
        monthly_income={monthly_income}
      />
    </div>
  )
}

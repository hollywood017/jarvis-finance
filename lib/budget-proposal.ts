import { getDb } from './db'
import { classifyCategory, type NWS } from './budget'

export interface ProposedBudget {
  category: string
  monthly_limit: number
  nws: NWS
  basis: string
}

export interface BudgetProposal {
  monthly_income: number
  monthly_spend: number
  budgets: ProposedBudget[]
  total_budget: number
  surplus: number
}

const ROUND = (n: number) => Math.ceil(n / 10) * 10

function median(values: number[]): number {
  if (values.length === 0) return 0
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid]
}

export function proposeBudget(): BudgetProposal {
  const db = getDb()
  const today = new Date()
  // Use 6 months of history for better pattern detection
  const start = new Date(today.getTime() - 180 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
  const end = today.toISOString().slice(0, 10)

  // Plaid sign convention: amount > 0 = outflow (spend), amount < 0 = inflow (income)
  const incomeRow = db.prepare(`
    SELECT COALESCE(SUM(-amount), 0) AS total
    FROM transactions
    WHERE date BETWEEN ? AND ? AND amount < 0
  `).get(start, end) as { total: number }
  const monthly_income = incomeRow.total / 3

  const monthlyByCategory = db.prepare(`
    SELECT category, substr(date, 1, 7) AS ym, SUM(amount) AS total
    FROM transactions
    WHERE date BETWEEN ? AND ? AND amount > 0
    GROUP BY category, ym
  `).all(start, end) as Array<{ category: string; ym: string; total: number }>

  const byCategory = new Map<string, number[]>()
  for (const row of monthlyByCategory) {
    if (!byCategory.has(row.category)) byCategory.set(row.category, [])
    byCategory.get(row.category)!.push(row.total)
  }

  let proposals: ProposedBudget[] = []
  for (const [category, monthlyTotals] of Array.from(byCategory.entries())) {
    const med = median(monthlyTotals)
    if (med <= 0) continue
    const limit = ROUND(med)
    proposals.push({
      category,
      monthly_limit: limit,
      nws: classifyCategory(category),
      basis: `Median of last 6 months: $${med.toFixed(0)}`,
    })
  }

  proposals.sort((a, b) => b.monthly_limit - a.monthly_limit)

  let total = proposals.reduce((s, p) => s + p.monthly_limit, 0)
  const cap = monthly_income > 0 ? monthly_income * 0.8 : total

  if (monthly_income > 0 && total > cap) {
    const scale = cap / total
    proposals = proposals.map(p => ({
      ...p,
      monthly_limit: ROUND(p.monthly_limit * scale),
      basis: p.basis + ' · scaled to fit 80% income cap',
    }))
    total = proposals.reduce((s, p) => s + p.monthly_limit, 0)
  }

  const monthly_spend = monthlyByCategory.reduce((s, r) => s + r.total, 0) / 3

  return {
    monthly_income,
    monthly_spend,
    budgets: proposals,
    total_budget: total,
    surplus: monthly_income - total,
  }
}

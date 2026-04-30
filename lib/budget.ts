import { getDb } from './db'
import { randomUUID } from 'crypto'

export type NWS = 'needs' | 'wants' | 'savings'

export interface BudgetRow {
  id: string
  category: string
  monthly_limit: number
  month: string
  nws: NWS | null
  spent: number
  created_at: string
}

// 50/30/20 — Needs / Wants / Savings classification by keyword
const NWS_MAP: Array<{ keywords: string[]; type: NWS }> = [
  {
    type: 'savings',
    keywords: ['savings', 'emergency fund', 'retirement', 'investment', 'transfer out', 'goal'],
  },
  {
    type: 'needs',
    keywords: [
      'housing', 'rent', 'mortgage', 'utilities', 'electric', 'gas bill', 'water',
      'internet', 'phone', 'mobile', 'groceries', 'grocery', 'supermarket',
      'transportation', 'auto', 'car payment', 'insurance', 'health', 'medical',
      'pharmacy', 'doctor', 'childcare', 'loan payment', 'minimum payment',
      'food and drink', 'community',
    ],
  },
  {
    type: 'wants',
    keywords: [
      'dining', 'restaurant', 'coffee', 'bar', 'entertainment', 'shopping', 'clothing',
      'apparel', 'travel', 'vacation', 'hotel', 'recreation', 'hobby', 'personal care',
      'beauty', 'gym', 'fitness', 'subscription', 'streaming', 'shops', 'amazon',
      'games', 'sport',
    ],
  },
]

export function classifyCategory(category: string): NWS {
  const lower = category.toLowerCase()
  for (const { keywords, type } of NWS_MAP) {
    if (keywords.some(k => lower.includes(k))) return type
  }
  return 'needs' // conservative default
}

export interface NWSBreakdown {
  needs: { budget: number; spent: number; target_pct: number }
  wants: { budget: number; spent: number; target_pct: number }
  savings: { budget: number; spent: number; target_pct: number }
  total_budget: number
  total_spent: number
  monthly_income: number
}

export function getNWSBreakdown(month: string, monthly_income: number): NWSBreakdown {
  const budgets = getBudgetsWithSpend(month)
  const result: NWSBreakdown = {
    needs:   { budget: 0, spent: 0, target_pct: 50 },
    wants:   { budget: 0, spent: 0, target_pct: 30 },
    savings: { budget: 0, spent: 0, target_pct: 20 },
    total_budget: 0,
    total_spent: 0,
    monthly_income,
  }
  for (const b of budgets) {
    const key = (b.nws ?? classifyCategory(b.category)) as NWS
    result[key].budget += b.monthly_limit
    result[key].spent  += b.spent
    result.total_budget += b.monthly_limit
    result.total_spent  += b.spent
  }
  return result
}

export function getBudgetsWithSpend(month: string): BudgetRow[] {
  const db = getDb()
  return db.prepare(`
    SELECT b.*, COALESCE(SUM(ABS(t.amount)), 0) AS spent
    FROM budgets b
    LEFT JOIN transactions t
      ON t.category = b.category
      AND t.date LIKE b.month || '-%'
      AND t.amount > 0
    WHERE b.month = ?
    GROUP BY b.id
    ORDER BY b.category
  `).all(month) as BudgetRow[]
}

export function createBudget(data: {
  category: string
  monthly_limit: number
  month: string
  nws?: NWS | null
}): BudgetRow {
  const db = getDb()
  const id = randomUUID()
  const nws = data.nws ?? classifyCategory(data.category)
  db.prepare(`
    INSERT INTO budgets (id, category, monthly_limit, month, nws)
    VALUES (?, ?, ?, ?, ?)
  `).run(id, data.category, data.monthly_limit, data.month, nws)
  return db.prepare('SELECT *, 0 AS spent FROM budgets WHERE id = ?').get(id) as BudgetRow
}

export function deleteBudget(id: string): void {
  getDb().prepare('DELETE FROM budgets WHERE id = ?').run(id)
}

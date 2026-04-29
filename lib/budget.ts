import { getDb } from './db'
import { randomUUID } from 'crypto'

export interface BudgetRow {
  id: string
  category: string
  monthly_limit: number
  month: string
  spent: number
  created_at: string
}

export function getBudgetsWithSpend(month: string): BudgetRow[] {
  const db = getDb()
  return db.prepare(`
    SELECT b.*, COALESCE(SUM(ABS(t.amount)), 0) AS spent
    FROM budgets b
    LEFT JOIN transactions t
      ON t.category = b.category
      AND t.date LIKE b.month || '-%'
    WHERE b.month = ?
    GROUP BY b.id
    ORDER BY b.category
  `).all(month) as BudgetRow[]
}

export function createBudget(data: { category: string; monthly_limit: number; month: string }): BudgetRow {
  const db = getDb()
  const id = randomUUID()
  db.prepare(`
    INSERT INTO budgets (id, category, monthly_limit, month)
    VALUES (?, ?, ?, ?)
  `).run(id, data.category, data.monthly_limit, data.month)
  return db.prepare('SELECT *, 0 AS spent FROM budgets WHERE id = ?').get(id) as BudgetRow
}

export function deleteBudget(id: string): void {
  getDb().prepare('DELETE FROM budgets WHERE id = ?').run(id)
}

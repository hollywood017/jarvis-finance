import { getDb } from './db'
import { randomUUID } from 'crypto'

export interface GoalRow {
  id: string
  name: string
  emoji: string
  target_amount: number
  saved_amount: number
  term: 'short' | 'long'
  category: string
  created_at: string
  completed_at: string | null
}

export function getGoals(): GoalRow[] {
  return getDb()
    .prepare('SELECT * FROM goals ORDER BY created_at DESC')
    .all() as GoalRow[]
}

export function createGoal(data: {
  name: string
  emoji: string
  target_amount: number
  term: 'short' | 'long'
  category: string
}): GoalRow {
  const db = getDb()
  const id = randomUUID()
  db.prepare(
    `INSERT INTO goals (id, name, emoji, target_amount, term, category) VALUES (?, ?, ?, ?, ?, ?)`
  ).run(id, data.name, data.emoji, data.target_amount, data.term, data.category)
  return db.prepare('SELECT * FROM goals WHERE id = ?').get(id) as GoalRow
}

export function contribute(id: string, amount: number): void {
  getDb()
    .prepare('UPDATE goals SET saved_amount = saved_amount + ? WHERE id = ?')
    .run(amount, id)
}

export function completeGoal(id: string): void {
  getDb()
    .prepare(`UPDATE goals SET completed_at = datetime('now') WHERE id = ?`)
    .run(id)
}

export function deleteGoal(id: string): void {
  getDb().prepare('DELETE FROM goals WHERE id = ?').run(id)
}

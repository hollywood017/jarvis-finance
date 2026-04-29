import { getDb } from './db'
import { randomUUID } from 'crypto'

export interface SubscriptionRow {
  id: string
  merchant: string
  amount: number
  interval_days: number
  last_active: string | null
  flagged: number
  created_at: string
}

export function getSubscriptions(): SubscriptionRow[] {
  return getDb().prepare(`
    SELECT * FROM subscriptions ORDER BY amount DESC
  `).all() as SubscriptionRow[]
}

export function createSubscription(data: {
  merchant: string
  amount: number
  interval_days: number
}): SubscriptionRow {
  const db = getDb()
  const id = randomUUID()
  db.prepare(`
    INSERT INTO subscriptions (id, merchant, amount, interval_days)
    VALUES (?, ?, ?, ?)
  `).run(id, data.merchant, data.amount, data.interval_days)
  return db.prepare('SELECT * FROM subscriptions WHERE id = ?').get(id) as SubscriptionRow
}

export function toggleFlag(id: string): void {
  getDb().prepare(`
    UPDATE subscriptions SET flagged = CASE WHEN flagged = 1 THEN 0 ELSE 1 END WHERE id = ?
  `).run(id)
}

export function deleteSubscription(id: string): void {
  getDb().prepare('DELETE FROM subscriptions WHERE id = ?').run(id)
}

export function detectSubscriptions(): number {
  // Stub — full implementation in Task 3
  return 0
}

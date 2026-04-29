import { randomUUID } from 'crypto'
import { getDb } from './db'

export const XP_VALUES = {
  budget_created: 50,
  goal_created: 75,
  goal_contributed: 25,
  goal_completed: 200,
  subscription_flagged: 30,
  jarvis_chat: 10,
  month_analyzed: 150,
  plaid_connected: 50,
} as const

export type XpEventType = keyof typeof XP_VALUES

export interface XpEvent {
  id: string
  event_type: string
  xp_awarded: number
  description: string
  created_at: string
}

export function awardXp(eventType: XpEventType, description: string): XpEvent {
  const db = getDb()
  const id = randomUUID()
  db.prepare(
    `INSERT INTO xp_events (id, event_type, xp_awarded, description) VALUES (?, ?, ?, ?)`
  ).run(id, eventType, XP_VALUES[eventType], description)
  const row = db.prepare('SELECT * FROM xp_events WHERE id = ?').get(id) as XpEvent | undefined
  if (!row) throw new Error('Failed to retrieve inserted xp_event')
  return row
}

export function getTotalXp(): number {
  const result = getDb()
    .prepare('SELECT COALESCE(SUM(xp_awarded), 0) AS total FROM xp_events')
    .get()
  return (result as { total: number }).total
}

export function getXpEvents(limit = 50): XpEvent[] {
  return getDb()
    .prepare('SELECT * FROM xp_events ORDER BY created_at DESC LIMIT ?')
    .all(limit) as XpEvent[]
}

export function xpToLevel(totalXp: number): { level: number; xpIntoLevel: number; xpToNext: number } {
  function xpForLevel(n: number): number {
    return 500 * (n - 1) * n / 2
  }
  let level = 1
  while (totalXp >= xpForLevel(level + 1)) {
    level++
  }
  return {
    level,
    xpIntoLevel: totalXp - xpForLevel(level),
    xpToNext: xpForLevel(level + 1) - xpForLevel(level),
  }
}

export function getXpSummary(): { totalXp: number; level: number; xpIntoLevel: number; xpToNext: number } {
  const totalXp = getTotalXp()
  const { level, xpIntoLevel, xpToNext } = xpToLevel(totalXp)
  return { totalXp, level, xpIntoLevel, xpToNext }
}

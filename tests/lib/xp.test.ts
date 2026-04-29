import { describe, it, expect, beforeEach, vi } from 'vitest'
import Database from 'better-sqlite3'

let db: Database.Database

const buildDb = () => {
  const d = new Database(':memory:')
  d.pragma('journal_mode = WAL')
  d.exec(`
    CREATE TABLE IF NOT EXISTS xp_events (
      id TEXT PRIMARY KEY,
      event_type TEXT NOT NULL,
      xp_awarded INTEGER NOT NULL,
      description TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `)
  return d
}

vi.mock('../../lib/db', () => ({
  getDb: () => db,
}))

import { awardXp, getTotalXp, getXpEvents, xpToLevel, getXpSummary } from '../../lib/xp'

describe('xp data layer', () => {
  beforeEach(() => {
    db = buildDb()
  })

  it('awardXp inserts row with correct xp_awarded and returns XpEvent', () => {
    const event = awardXp('budget_created', 'test')
    expect(event.id).toBeTruthy()
    expect(event.event_type).toBe('budget_created')
    expect(event.xp_awarded).toBe(50)
    expect(event.description).toBe('test')
    expect(event.created_at).toBeTruthy()
  })

  it('getTotalXp returns 0 when no rows', () => {
    expect(getTotalXp()).toBe(0)
  })

  it('getTotalXp returns correct sum after multiple awards', () => {
    awardXp('budget_created', 'a')
    awardXp('goal_created', 'b')
    expect(getTotalXp()).toBe(50 + 75)
  })

  it('getXpEvents returns rows in descending created_at order', () => {
    db.prepare(
      `INSERT INTO xp_events (id, event_type, xp_awarded, description, created_at) VALUES (?, ?, ?, ?, ?)`
    ).run('id-1', 'jarvis_chat', 10, 'first', '2026-01-01 00:00:00')
    db.prepare(
      `INSERT INTO xp_events (id, event_type, xp_awarded, description, created_at) VALUES (?, ?, ?, ?, ?)`
    ).run('id-2', 'budget_created', 50, 'second', '2026-01-02 00:00:00')
    const events = getXpEvents()
    expect(events.length).toBe(2)
    expect(events[0].xp_awarded).toBe(50)
    expect(events[1].xp_awarded).toBe(10)
  })

  it('xpToLevel returns correct level for boundary values', () => {
    expect(xpToLevel(0).level).toBe(1)
    expect(xpToLevel(499).level).toBe(1)
    expect(xpToLevel(500).level).toBe(2)
    expect(xpToLevel(1499).level).toBe(2)
    expect(xpToLevel(1500).level).toBe(3)
  })

  it('getXpSummary returns object with required fields', () => {
    awardXp('goal_completed', 'big win')
    const summary = getXpSummary()
    expect(summary).toHaveProperty('totalXp')
    expect(summary).toHaveProperty('level')
    expect(summary).toHaveProperty('xpIntoLevel')
    expect(summary).toHaveProperty('xpToNext')
    expect(summary.totalXp).toBe(200)
  })
})

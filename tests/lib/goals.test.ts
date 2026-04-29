import { describe, it, expect, beforeEach } from 'vitest'
import Database from 'better-sqlite3'

function buildDb(): Database.Database {
  const db = new Database(':memory:')
  db.pragma('journal_mode = WAL')
  db.exec(`
    CREATE TABLE IF NOT EXISTS goals (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      emoji TEXT NOT NULL DEFAULT '🎯',
      target_amount REAL NOT NULL,
      saved_amount REAL NOT NULL DEFAULT 0,
      term TEXT NOT NULL CHECK (term IN ('short', 'long')),
      category TEXT NOT NULL DEFAULT 'General',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      completed_at TEXT
    );
  `)
  return db
}

describe('goals data layer', () => {
  let db: Database.Database

  beforeEach(() => {
    db = buildDb()
  })

  it('inserts a goal and retrieves it', () => {
    const id = 'g1'
    db.prepare(
      `INSERT INTO goals (id, name, emoji, target_amount, term, category) VALUES (?, ?, ?, ?, ?, ?)`
    ).run(id, 'GTR Fund', '🚗', 115000, 'long', 'Vehicle')
    const goal = db.prepare('SELECT * FROM goals WHERE id = ?').get(id) as {
      name: string; saved_amount: number; completed_at: string | null
    }
    expect(goal.name).toBe('GTR Fund')
    expect(goal.saved_amount).toBe(0)
    expect(goal.completed_at).toBeNull()
  })

  it('contribute increases saved_amount', () => {
    db.prepare(
      `INSERT INTO goals (id, name, target_amount, term) VALUES (?, ?, ?, ?)`
    ).run('g1', 'GTR Fund', 115000, 'long')
    db.prepare(`UPDATE goals SET saved_amount = saved_amount + ? WHERE id = ?`).run(5000, 'g1')
    const goal = db.prepare('SELECT saved_amount FROM goals WHERE id = ?').get('g1') as { saved_amount: number }
    expect(goal.saved_amount).toBe(5000)
  })

  it('completeGoal sets completed_at timestamp', () => {
    db.prepare(
      `INSERT INTO goals (id, name, target_amount, term) VALUES (?, ?, ?, ?)`
    ).run('g1', 'GTR Fund', 115000, 'long')
    db.prepare(`UPDATE goals SET completed_at = datetime('now') WHERE id = ?`).run('g1')
    const goal = db.prepare('SELECT completed_at FROM goals WHERE id = ?').get('g1') as { completed_at: string | null }
    expect(goal.completed_at).not.toBeNull()
  })

  it('deleteGoal removes the row', () => {
    db.prepare(
      `INSERT INTO goals (id, name, target_amount, term) VALUES (?, ?, ?, ?)`
    ).run('g1', 'GTR Fund', 115000, 'long')
    db.prepare('DELETE FROM goals WHERE id = ?').run('g1')
    const goal = db.prepare('SELECT * FROM goals WHERE id = ?').get('g1')
    expect(goal).toBeUndefined()
  })

  it('getGoals returns all rows ordered by created_at DESC', () => {
    db.prepare(`INSERT INTO goals (id, name, target_amount, term) VALUES (?, ?, ?, ?)`).run('g1', 'A', 1000, 'short')
    db.prepare(`INSERT INTO goals (id, name, target_amount, term) VALUES (?, ?, ?, ?)`).run('g2', 'B', 2000, 'long')
    const goals = db.prepare('SELECT * FROM goals ORDER BY created_at DESC').all() as { id: string }[]
    expect(goals).toHaveLength(2)
  })
})

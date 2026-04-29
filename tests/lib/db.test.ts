import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import Database from 'better-sqlite3'
import { getDb } from '@/lib/db'

function buildSchema(db: Database.Database): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS accounts (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      type TEXT NOT NULL,
      balance REAL NOT NULL DEFAULT 0,
      plaid_account_id TEXT UNIQUE,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS transactions (
      id TEXT PRIMARY KEY,
      account_id TEXT NOT NULL,
      amount REAL NOT NULL,
      merchant TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Uncategorized',
      date TEXT NOT NULL,
      notes TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (account_id) REFERENCES accounts(id)
    );
    CREATE TABLE IF NOT EXISTS budgets (
      id TEXT PRIMARY KEY,
      category TEXT NOT NULL,
      monthly_limit REAL NOT NULL,
      month TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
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
    CREATE TABLE IF NOT EXISTS subscriptions (
      id TEXT PRIMARY KEY,
      merchant TEXT NOT NULL,
      amount REAL NOT NULL,
      interval_days INTEGER NOT NULL DEFAULT 30,
      last_active TEXT,
      flagged INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS xp_events (
      id TEXT PRIMARY KEY,
      event_type TEXT NOT NULL,
      xp_awarded INTEGER NOT NULL,
      description TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS jarvis_memory (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      content TEXT NOT NULL,
      month TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS monthly_reports (
      id TEXT PRIMARY KEY,
      month TEXT NOT NULL UNIQUE,
      income REAL NOT NULL DEFAULT 0,
      total_spend REAL NOT NULL DEFAULT 0,
      saved REAL NOT NULL DEFAULT 0,
      insights_json TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `)
}

describe('database schema', () => {
  let db: Database.Database

  beforeEach(() => {
    db = new Database(':memory:')
    db.pragma('journal_mode = WAL')
    buildSchema(db)
  })

  afterEach(() => {
    db.close()
  })

  it('creates all 8 required tables', () => {
    const tables = db
      .prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name")
      .all() as { name: string }[]
    const names = tables.map((t) => t.name)
    expect(names).toContain('accounts')
    expect(names).toContain('transactions')
    expect(names).toContain('budgets')
    expect(names).toContain('goals')
    expect(names).toContain('subscriptions')
    expect(names).toContain('xp_events')
    expect(names).toContain('jarvis_memory')
    expect(names).toContain('monthly_reports')
  })

  it('rejects invalid goal term', () => {
    expect(() => {
      db.prepare(
        `INSERT INTO goals (id, name, target_amount, term) VALUES (?, ?, ?, ?)`
      ).run('g1', 'Test', 1000, 'invalid')
    }).toThrow()
  })

  it('accepts valid goal terms', () => {
    db.prepare(`INSERT INTO goals (id, name, target_amount, term) VALUES (?, ?, ?, ?)`).run('g1', 'GTR', 115000, 'long')
    db.prepare(`INSERT INTO goals (id, name, target_amount, term) VALUES (?, ?, ?, ?)`).run('g2', 'Turbo kit', 2800, 'short')
    const goals = db.prepare('SELECT * FROM goals').all()
    expect(goals).toHaveLength(2)
  })

  it('inserts and retrieves an account', () => {
    db.prepare(
      `INSERT INTO accounts (id, name, type, balance) VALUES (?, ?, ?, ?)`
    ).run('acc-1', 'Checking', 'depository', 1500.0)
    const account = db.prepare(`SELECT * FROM accounts WHERE id = ?`).get('acc-1') as { name: string; balance: number }
    expect(account.name).toBe('Checking')
    expect(account.balance).toBe(1500.0)
  })

  it('enforces foreign key from transactions to accounts', () => {
    db.pragma('foreign_keys = ON')
    expect(() => {
      db.prepare(
        `INSERT INTO transactions (id, account_id, amount, merchant, date) VALUES (?, ?, ?, ?, ?)`
      ).run('t1', 'nonexistent-account', 50, 'Target', '2026-04-01')
    }).toThrow()
  })

  it('getDb returns a Database instance without throwing', () => {
    expect(() => getDb()).not.toThrow()
  })
})

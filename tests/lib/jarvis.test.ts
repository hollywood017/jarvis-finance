import { describe, it, expect, beforeEach, vi } from 'vitest'
import Database from 'better-sqlite3'

let db: Database.Database

// Create in-memory DB before mock is set up
const buildDb = () => {
  const d = new Database(':memory:')
  d.pragma('journal_mode = WAL')
  d.exec(`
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
  return d
}

vi.mock('../../lib/db', () => ({
  getDb: () => db,
}))

// Import AFTER mock is set up
import { saveMemory, getRecentMemories, saveMonthlyReport, getMonthlyReport, getFinancialContext } from '../../lib/jarvis'

describe('jarvis data layer', () => {
  beforeEach(() => {
    db = buildDb()
  })

  it('saveMemory inserts a row, getRecentMemories returns it', () => {
    const memory = saveMemory({ type: 'observation', content: 'Spending increased in dining', month: '2026-04' })
    expect(memory.id).toBeTruthy()
    expect(memory.type).toBe('observation')
    expect(memory.content).toBe('Spending increased in dining')
    expect(memory.month).toBe('2026-04')

    const memories = getRecentMemories(10)
    expect(memories).toHaveLength(1)
    expect(memories[0].id).toBe(memory.id)
  })

  it('saveMonthlyReport upserts correctly', () => {
    saveMonthlyReport({ month: '2026-03', income: 5000, total_spend: 3000, saved: 2000, insights_json: '[]' })
    saveMonthlyReport({ month: '2026-03', income: 6000, total_spend: 3500, saved: 2500, insights_json: '["updated"]' })

    const count = (db.prepare('SELECT COUNT(*) AS cnt FROM monthly_reports WHERE month = ?').get('2026-03') as { cnt: number }).cnt
    expect(count).toBe(1)

    const report = getMonthlyReport('2026-03')
    expect(report).not.toBeNull()
    expect(report!.income).toBe(6000)
    expect(report!.total_spend).toBe(3500)
    expect(report!.saved).toBe(2500)
    expect(report!.insights_json).toBe('["updated"]')
  })

  it('getMonthlyReport returns null for missing month, returns report for existing month', () => {
    const missing = getMonthlyReport('2020-01')
    expect(missing).toBeNull()

    saveMonthlyReport({ month: '2026-04', income: 4000, total_spend: 2500, saved: 1500, insights_json: '[]' })
    const found = getMonthlyReport('2026-04')
    expect(found).not.toBeNull()
    expect(found!.month).toBe('2026-04')
  })

  it('adaptive tier: 0 rows → generic, 3 rows → pattern, 6 rows → predictive', () => {
    expect(getFinancialContext('2026-01').adaptiveTier).toBe('generic')

    saveMonthlyReport({ month: '2026-01', income: 5000, total_spend: 3000, saved: 2000, insights_json: '[]' })
    saveMonthlyReport({ month: '2026-02', income: 5000, total_spend: 3000, saved: 2000, insights_json: '[]' })
    saveMonthlyReport({ month: '2026-03', income: 5000, total_spend: 3000, saved: 2000, insights_json: '[]' })
    expect(getFinancialContext('2026-03').adaptiveTier).toBe('pattern')

    saveMonthlyReport({ month: '2026-04', income: 5000, total_spend: 3000, saved: 2000, insights_json: '[]' })
    saveMonthlyReport({ month: '2026-05', income: 5000, total_spend: 3000, saved: 2000, insights_json: '[]' })
    saveMonthlyReport({ month: '2026-06', income: 5000, total_spend: 3000, saved: 2000, insights_json: '[]' })
    expect(getFinancialContext('2026-06').adaptiveTier).toBe('predictive')
  })

  it('getFinancialContext runs without error on empty DB', () => {
    const ctx = getFinancialContext('2026-04')
    expect(ctx.currentMonth).toBe('2026-04')
    expect(ctx.budgets).toEqual([])
    expect(ctx.goals).toEqual([])
    expect(ctx.subscriptions).toEqual([])
    expect(ctx.recentTransactions).toEqual([])
    expect(ctx.monthlyReports).toEqual([])
    expect(ctx.memories).toEqual([])
    expect(ctx.adaptiveTier).toBe('generic')
  })
})

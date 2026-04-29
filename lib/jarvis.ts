import { randomUUID } from 'crypto'
import { getDb } from './db'
import { getBudgetsWithSpend } from './budget'

export interface FinancialContext {
  currentMonth: string
  netWorth: number
  monthlyIncome: number
  monthlySpend: number
  accounts: Array<{ name: string; type: string; balance: number }>
  budgets: Array<{ category: string; monthly_limit: number; spent: number }>
  goals: Array<{ name: string; emoji: string; target_amount: number; saved_amount: number; term: string }>
  subscriptions: Array<{ merchant: string; amount: number; interval_days: number; flagged: number }>
  recentTransactions: Array<{ merchant: string; amount: number; category: string; date: string }>
  monthlyReports: MonthlyReport[]
  memories: JarvisMemory[]
  adaptiveTier: 'generic' | 'pattern' | 'predictive'
}

export interface JarvisMemory {
  id: string; type: string; content: string; month: string; created_at: string
}

export interface MonthlyReport {
  id: string; month: string; income: number; total_spend: number; saved: number
  insights_json: string; created_at: string
}

export function getMonthlyReports(limit: number): MonthlyReport[] {
  return getDb().prepare('SELECT * FROM monthly_reports ORDER BY month DESC LIMIT ?').all(limit) as MonthlyReport[]
}

export function getRecentMemories(limit: number): JarvisMemory[] {
  return getDb().prepare('SELECT * FROM jarvis_memory ORDER BY created_at DESC LIMIT ?').all(limit) as JarvisMemory[]
}

export function saveMemory(data: { type: string; content: string; month: string }): JarvisMemory {
  const db = getDb()
  const id = randomUUID()
  db.prepare('INSERT INTO jarvis_memory (id, type, content, month) VALUES (?, ?, ?, ?)').run(id, data.type, data.content, data.month)
  const row = db.prepare('SELECT * FROM jarvis_memory WHERE id = ?').get(id)
  if (!row) throw new Error(`Failed to save memory ${id}`)
  return row as JarvisMemory
}

export function saveMonthlyReport(data: { month: string; income: number; total_spend: number; saved: number; insights_json: string }): MonthlyReport {
  const db = getDb()
  const id = randomUUID() // discarded on conflict — existing row id is preserved by SQLite upsert
  db.prepare(`
    INSERT INTO monthly_reports (id, month, income, total_spend, saved, insights_json)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(month) DO UPDATE SET
      income = excluded.income,
      total_spend = excluded.total_spend,
      saved = excluded.saved,
      insights_json = excluded.insights_json
  `).run(id, data.month, data.income, data.total_spend, data.saved, data.insights_json)
  const row = db.prepare('SELECT * FROM monthly_reports WHERE month = ?').get(data.month)
  if (!row) throw new Error(`Failed to save monthly report for ${data.month}`)
  return row as MonthlyReport
}

export function getMonthlyReport(month: string): MonthlyReport | null {
  const row = getDb().prepare('SELECT * FROM monthly_reports WHERE month = ?').get(month)
  return row ? (row as MonthlyReport) : null
}

export function getFinancialContext(month: string): FinancialContext {
  const db = getDb()
  return db.transaction((): FinancialContext => {
    const budgets = getBudgetsWithSpend(month).map(b => ({
      category: b.category,
      monthly_limit: b.monthly_limit,
      spent: b.spent,
    }))

    const goals = db.prepare(
      'SELECT name, emoji, target_amount, saved_amount, term FROM goals WHERE completed_at IS NULL ORDER BY created_at DESC'
    ).all() as FinancialContext['goals']

    const subscriptions = db.prepare(
      'SELECT merchant, amount, interval_days, flagged FROM subscriptions ORDER BY amount DESC'
    ).all() as FinancialContext['subscriptions']

    const recentTransactions = db.prepare(
      "SELECT merchant, amount, category, date FROM transactions WHERE date >= date('now', '-30 days') ORDER BY date DESC LIMIT 50"
    ).all() as FinancialContext['recentTransactions']

    const monthlyReports = getMonthlyReports(6)
    const memories = getRecentMemories(10)

    const reportCount = (db.prepare('SELECT COUNT(DISTINCT month) AS cnt FROM monthly_reports').get() as { cnt: number }).cnt
    let adaptiveTier: FinancialContext['adaptiveTier']
    if (reportCount >= 6) adaptiveTier = 'predictive'
    else if (reportCount >= 3) adaptiveTier = 'pattern'
    else adaptiveTier = 'generic'

    const netWorth = (db.prepare(`
      SELECT COALESCE(SUM(CASE WHEN type IN ('credit','loan') THEN -balance ELSE balance END), 0) AS total
      FROM accounts
    `).get() as { total: number }).total

    const accounts = db.prepare(
      'SELECT name, type, balance FROM accounts ORDER BY type, name'
    ).all() as FinancialContext['accounts']

    const monthlyIncome = (db.prepare(
      `SELECT COALESCE(SUM(-amount), 0) AS total FROM transactions WHERE date LIKE ? || '-%' AND amount < 0`
    ).get(month) as { total: number }).total

    const monthlySpend = (db.prepare(
      `SELECT COALESCE(SUM(amount), 0) AS total FROM transactions WHERE date LIKE ? || '-%' AND amount > 0`
    ).get(month) as { total: number }).total

    return {
      currentMonth: month, netWorth, monthlyIncome, monthlySpend, accounts,
      budgets, goals, subscriptions, recentTransactions, monthlyReports, memories, adaptiveTier,
    }
  })()
}

export function buildSystemPrompt(ctx: FinancialContext): string {
  const tierDescriptions: Record<FinancialContext['adaptiveTier'], string> = {
    generic: 'Getting acquainted',
    pattern: 'Pattern recognition active',
    predictive: 'Predictive mode active',
  }

  const lines: string[] = [
    'You are J.A.R.V.I.S., personal financial co-pilot. Calm, British-adjacent, direct.',
    'Address the user as "sir". Never preachy. Surface most important insight first.',
    'End responses with a question or suggestion. Reference past observations naturally.',
    '',
    '=== CURRENT FINANCIAL CONTEXT ===',
    `Month: ${ctx.currentMonth}`,
    `Advisory mode: ${ctx.adaptiveTier} - ${tierDescriptions[ctx.adaptiveTier]}`,
    `Net worth: $${ctx.netWorth.toFixed(0)} (assets minus credit/loan debt)`,
    `Income this month: $${ctx.monthlyIncome.toFixed(0)} | Spend this month: $${ctx.monthlySpend.toFixed(0)}`,
    '',
    'ACCOUNTS:',
  ]
  for (const a of ctx.accounts) {
    const debt = a.type === 'credit' || a.type === 'loan'
    lines.push(`- ${a.name} (${a.type}): $${a.balance.toFixed(0)}${debt ? ' [DEBT]' : ''}`)
  }
  lines.push('', 'BUDGETS:')

  for (const b of ctx.budgets) {
    const pct = b.monthly_limit > 0 ? Math.round((b.spent / b.monthly_limit) * 100) : 0
    lines.push(`- ${b.category}: $${b.spent} spent of $${b.monthly_limit} limit (${pct}%)`)
  }

  lines.push('', 'ACTIVE GOALS:')
  for (const g of ctx.goals) {
    const pct = g.target_amount > 0 ? Math.round((g.saved_amount / g.target_amount) * 100) : 0
    lines.push(`- ${g.emoji} ${g.name}: $${g.saved_amount} of $${g.target_amount} (${pct}%) [${g.term}-term]`)
  }

  const monthlyTotal = ctx.subscriptions.reduce((sum, s) => sum + s.amount, 0)
  lines.push('', `SUBSCRIPTIONS ($${monthlyTotal}/mo):`)
  for (const s of ctx.subscriptions) {
    const flag = s.flagged ? ' [FLAGGED FOR CANCELLATION]' : ''
    lines.push(`- ${s.merchant}: $${s.amount}/cycle${flag}`)
  }

  lines.push('', 'RECENT TRANSACTIONS (last 30 days):')
  for (const t of ctx.recentTransactions) {
    lines.push(`- ${t.date} | ${t.merchant} | ${t.category} | $${t.amount}`)
  }

  if (ctx.adaptiveTier !== 'generic') {
    lines.push('', '=== FINANCIAL HISTORY ===', 'PAST MONTHLY REPORTS:')
    for (const r of ctx.monthlyReports) {
      lines.push(`- ${r.month}: income $${r.income}, spent $${r.total_spend}, saved $${r.saved}`)
    }
    lines.push('', 'JARVIS OBSERVATIONS:')
    for (const m of ctx.memories) {
      lines.push(`- [${m.type}] ${m.month}: ${m.content}`)
    }
  }

  lines.push('')
  if (ctx.adaptiveTier === 'generic') {
    lines.push('Apply 50/30/20 framework as reference. Do not claim to know the user\'s patterns yet.')
  } else if (ctx.adaptiveTier === 'pattern') {
    lines.push(`You have ${ctx.monthlyReports.length} months of history. Reference observed spending patterns. Note deviations from typical behaviour.`)
  } else {
    lines.push(`You have ${ctx.monthlyReports.length} months of history. Make forward-looking predictions. Flag upcoming risk based on trajectory.`)
  }

  return lines.join('\n')
}

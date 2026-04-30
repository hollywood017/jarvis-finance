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

export interface DetectOptions {
  /** Filter to specific account IDs (e.g. Capital One only). Empty = all accounts. */
  accountIds?: string[]
}

export function detectSubscriptions(opts: DetectOptions = {}): number {
  const db = getDb()

  // Build optional account filter
  const hasFilter = opts.accountIds && opts.accountIds.length > 0
  const accountFilter = hasFilter
    ? `AND account_id IN (${opts.accountIds!.map(() => '?').join(',')})`
    : ''
  const filterParams: string[] = hasFilter ? opts.accountIds! : []

  // Scan ALL historical transactions — no date cap — for recurring pattern detection
  const candidates = (db.prepare(`
    SELECT
      merchant,
      COUNT(*) as occurrence_count,
      AVG(amount) as avg_amount,
      MAX(date) as last_active,
      MIN(date) as first_active
    FROM transactions
    WHERE amount > 0 ${accountFilter}
    GROUP BY merchant
    HAVING occurrence_count >= 2
  `).all(...filterParams)) as Array<{
    merchant: string
    occurrence_count: number
    avg_amount: number
    last_active: string
    first_active: string
  }>

  let detected = 0

  for (const candidate of candidates) {
    // Get all dates for this merchant sorted
    const dateParams: string[] = [candidate.merchant, ...filterParams]
    const dates = (db.prepare(
      `SELECT date FROM transactions WHERE merchant = ? AND amount > 0 ${accountFilter} ORDER BY date ASC`
    ).all(...dateParams) as Array<{ date: string }>).map(r => r.date)

    if (dates.length < 2) continue

    // Average gap between consecutive charges
    let totalGap = 0
    for (let i = 1; i < dates.length; i++) {
      const gap = (new Date(dates[i]).getTime() - new Date(dates[i - 1]).getTime()) / (1000 * 60 * 60 * 24)
      totalGap += gap
    }
    const avgGap = totalGap / (dates.length - 1)

    // Accept monthly (25–35 days), bi-monthly (~60), quarterly (~90), or weekly (5–9 days)
    const isWeekly    = avgGap >= 5  && avgGap <= 9
    const isMonthly   = avgGap >= 25 && avgGap <= 35
    const isBiMonthly = avgGap >= 55 && avgGap <= 65
    const isQuarterly = avgGap >= 85 && avgGap <= 95
    const isAnnual    = avgGap >= 355 && avgGap <= 375
    if (!isWeekly && !isMonthly && !isBiMonthly && !isQuarterly && !isAnnual) continue

    // Skip if already tracked
    const existing = db.prepare(
      'SELECT id FROM subscriptions WHERE merchant = ?'
    ).get(candidate.merchant)
    if (existing) continue

    // Auto-flag dormant high-cost subs
    const ageDays = (Date.now() - new Date(candidate.last_active).getTime()) / (1000 * 60 * 60 * 24)
    const annual = candidate.avg_amount * (365 / Math.max(avgGap, 1))
    const autoFlag = ageDays > 60 && annual > 200 ? 1 : 0

    db.prepare(`
      INSERT INTO subscriptions (id, merchant, amount, interval_days, last_active, flagged)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(
      randomUUID(),
      candidate.merchant,
      candidate.avg_amount,
      Math.round(avgGap),
      candidate.last_active,
      autoFlag
    )
    detected++
  }

  return detected
}

/** Return account IDs for institutions whose name contains the given keyword. */
export function getAccountIdsByInstitution(keyword: string): string[] {
  const db = getDb()
  const rows = db.prepare(`
    SELECT a.id FROM accounts a
    JOIN plaid_items p ON a.plaid_item_id = p.item_id
    WHERE LOWER(p.institution_name) LIKE ?
       OR LOWER(a.name) LIKE ?
  `).all(`%${keyword.toLowerCase()}%`, `%${keyword.toLowerCase()}%`) as Array<{ id: string }>
  return rows.map(r => r.id)
}

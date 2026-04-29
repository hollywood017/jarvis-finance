/**
 * Weekly maintenance: Plaid balance sync + subscription detection + dormant flagging.
 * Run: npx tsx scripts/weekly-sync.ts
 * Requires PLAID_CLIENT_ID, PLAID_SECRET, PLAID_ENV in .env.local
 */

import 'dotenv/config'
import path from 'path'
import { config } from 'dotenv'

// Load .env.local
config({ path: path.join(process.cwd(), '.env.local') })

import { getDb } from '../lib/db'
import { plaidClient } from '../lib/plaid'
import { detectSubscriptions } from '../lib/subscriptions'

async function run() {
  const db = getDb()
  const items = db.prepare('SELECT item_id, access_token FROM plaid_items').all() as Array<{
    item_id: string
    access_token: string
  }>

  if (items.length === 0) {
    console.log('No linked Plaid accounts. Nothing to sync.')
    process.exit(0)
  }

  console.log(`Syncing ${items.length} institution(s)...`)

  const accountMap = new Map<string, string>()
  const accountRows = db
    .prepare('SELECT id, plaid_account_id FROM accounts WHERE plaid_account_id IS NOT NULL')
    .all() as Array<{ id: string; plaid_account_id: string }>
  for (const row of accountRows) accountMap.set(row.plaid_account_id, row.id)

  const upsertTx = db.prepare(`
    INSERT INTO transactions (id, account_id, amount, merchant, category, date)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET amount=excluded.amount, merchant=excluded.merchant, category=excluded.category
  `)
  const updateBalance = db.prepare('UPDATE accounts SET balance=? WHERE plaid_account_id=?')

  const endDate = new Date().toISOString().slice(0, 10)
  const startDate = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)

  let totalTx = 0

  for (const { access_token } of items) {
    // Sync transactions
    const txRes = await plaidClient.transactionsGet({
      access_token,
      start_date: startDate,
      end_date: endDate,
      options: { count: 500, offset: 0 },
    })
    for (const tx of txRes.data.transactions) {
      const account_id = accountMap.get(tx.account_id)
      if (!account_id) continue
      upsertTx.run(
        tx.transaction_id,
        account_id,
        tx.amount,
        tx.merchant_name ?? tx.name,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (tx as any).personal_finance_category?.primary ?? tx.category?.[0] ?? 'Uncategorized',
        tx.date
      )
      totalTx++
    }

    // Update balances
    const balRes = await plaidClient.accountsGet({ access_token })
    for (const acc of balRes.data.accounts) {
      updateBalance.run(acc.balances.current ?? 0, acc.account_id)
      console.log(`  ${acc.name} (${acc.type}): $${acc.balances.current?.toFixed(2)}`)
    }
  }

  console.log(`\nSynced ${totalTx} transactions.`)

  // Detect + flag subscriptions
  const newSubs = detectSubscriptions()
  console.log(`Detected ${newSubs} new subscriptions.`)

  // Report flagged
  const flagged = db
    .prepare('SELECT merchant, amount, last_active FROM subscriptions WHERE flagged=1 ORDER BY amount DESC')
    .all() as Array<{ merchant: string; amount: number; last_active: string | null }>

  if (flagged.length > 0) {
    console.log(`\n⚑ ${flagged.length} dormant subscription(s) flagged for review:`)
    for (const s of flagged) {
      const annual = (s.amount * 365) / 30
      console.log(`  ${s.merchant} — $${s.amount.toFixed(2)}/mo ($${annual.toFixed(0)}/yr) · last seen ${s.last_active ?? 'unknown'}`)
    }
  } else {
    console.log('No dormant subscriptions flagged.')
  }

  console.log('\nWeekly sync complete.')
}

run().catch(err => {
  console.error('Sync failed:', err)
  process.exit(1)
})

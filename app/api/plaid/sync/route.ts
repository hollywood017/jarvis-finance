import { NextResponse } from 'next/server'
import { plaidClient } from '@/lib/plaid'
import { getDb } from '@/lib/db'
import { detectSubscriptions } from '@/lib/subscriptions'

export async function POST() {
  const db = getDb()

  // Get stored access token
  const tokenRow = db.prepare("SELECT value FROM settings WHERE key='plaid_access_token'").get() as { value: string } | undefined
  if (!tokenRow) {
    return NextResponse.json({ error: 'No linked account. Connect a bank first.' }, { status: 400 })
  }
  const access_token = tokenRow.value

  try {
    // Fetch transactions — last 90 days
    const endDate = new Date().toISOString().slice(0, 10)
    const startDate = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)

    const txRes = await plaidClient.transactionsGet({
      access_token,
      start_date: startDate,
      end_date: endDate,
      options: { count: 500, offset: 0 },
    })

    const transactions = txRes.data.transactions

    // Build plaid_account_id → internal id map
    const accountMap = new Map<string, string>()
    const accountRows = db.prepare('SELECT id, plaid_account_id FROM accounts WHERE plaid_account_id IS NOT NULL').all() as Array<{ id: string; plaid_account_id: string }>
    for (const row of accountRows) {
      accountMap.set(row.plaid_account_id, row.id)
    }

    // Upsert transactions
    const upsertTx = db.prepare(`
      INSERT INTO transactions (id, account_id, amount, merchant, category, date)
      VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        amount = excluded.amount,
        merchant = excluded.merchant,
        category = excluded.category
    `)

    let synced = 0
    for (const tx of transactions) {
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
      synced++
    }

    // Refresh account balances
    const balancesRes = await plaidClient.accountsGet({ access_token })
    const updateBalance = db.prepare('UPDATE accounts SET balance=? WHERE plaid_account_id=?')
    for (const acc of balancesRes.data.accounts) {
      updateBalance.run(acc.balances.current ?? 0, acc.account_id)
    }

    // Auto-detect subscriptions after sync
    let newSubscriptions = 0
    try {
      newSubscriptions = detectSubscriptions()
    } catch {
      // non-fatal
    }

    const updatedAccounts = db.prepare('SELECT * FROM accounts ORDER BY name').all()
    return NextResponse.json({ synced, newSubscriptions, accounts: updatedAccounts })
  } catch (error) {
    console.error('Plaid sync error:', error)
    return NextResponse.json({ error: 'Sync failed. Try again, sir.' }, { status: 502 })
  }
}

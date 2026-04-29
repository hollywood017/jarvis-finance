import { NextResponse } from 'next/server'
import { plaidClient } from '@/lib/plaid'
import { getDb } from '@/lib/db'
import { awardXp } from '@/lib/xp'
import { randomUUID } from 'crypto'

export async function POST(request: Request) {
  const { public_token } = await request.json()
  if (!public_token) {
    return NextResponse.json({ error: 'public_token required' }, { status: 400 })
  }

  try {
    // Exchange public token for access token
    const exchangeRes = await plaidClient.itemPublicTokenExchange({ public_token })
    const access_token = exchangeRes.data.access_token

    // Get accounts
    const accountsRes = await plaidClient.accountsGet({ access_token })
    const plaidAccounts = accountsRes.data.accounts

    const db = getDb()

    // Check if this is first-ever link (for XP)
    const existing = db.prepare('SELECT COUNT(*) as c FROM accounts').get() as { c: number }
    const isFirst = existing.c === 0

    // Store access token in settings
    db.prepare(`INSERT INTO settings (key, value) VALUES ('plaid_access_token', ?)
      ON CONFLICT(key) DO UPDATE SET value=excluded.value`
    ).run(access_token)

    // Upsert accounts
    const upsertAccount = db.prepare(`
      INSERT INTO accounts (id, name, type, balance, plaid_account_id)
      VALUES (?, ?, ?, ?, ?)
      ON CONFLICT(plaid_account_id) DO UPDATE SET
        balance = excluded.balance,
        name = excluded.name
    `)

    const accounts = plaidAccounts.map(acc => {
      upsertAccount.run(
        randomUUID(),
        acc.name,
        acc.type,
        acc.balances.current ?? 0,
        acc.account_id
      )
      return { name: acc.name, type: acc.type, balance: acc.balances.current ?? 0 }
    })

    // Award XP on first link
    if (isFirst) {
      awardXp('plaid_connected', 'First bank account linked — financial systems online')
    }

    return NextResponse.json({ accounts })
  } catch (error) {
    console.error('Plaid exchange error:', error)
    return NextResponse.json({ error: 'Failed to link account' }, { status: 502 })
  }
}

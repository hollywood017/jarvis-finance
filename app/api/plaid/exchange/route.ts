import { NextResponse } from 'next/server'
import { plaidClient } from '@/lib/plaid'
import { getDb } from '@/lib/db'
import { awardXp } from '@/lib/xp'
import { randomUUID } from 'crypto'

export async function POST(request: Request) {
  const { public_token, institution_name } = await request.json()
  if (!public_token) {
    return NextResponse.json({ error: 'public_token required' }, { status: 400 })
  }

  try {
    const exchangeRes = await plaidClient.itemPublicTokenExchange({ public_token })
    const access_token = exchangeRes.data.access_token
    const item_id = exchangeRes.data.item_id

    const accountsRes = await plaidClient.accountsGet({ access_token })
    const plaidAccounts = accountsRes.data.accounts

    const db = getDb()

    const existing = db.prepare('SELECT COUNT(*) as c FROM accounts').get() as { c: number }
    const isFirst = existing.c === 0

    // Store token keyed by item_id — supports multiple institutions
    db.prepare(`
      INSERT INTO plaid_items (item_id, access_token, institution_name)
      VALUES (?, ?, ?)
      ON CONFLICT(item_id) DO UPDATE SET
        access_token = excluded.access_token,
        institution_name = excluded.institution_name
    `).run(item_id, access_token, institution_name ?? '')

    const upsertAccount = db.prepare(`
      INSERT INTO accounts (id, name, type, balance, plaid_account_id, plaid_item_id)
      VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT(plaid_account_id) DO UPDATE SET
        balance = excluded.balance,
        name = excluded.name,
        plaid_item_id = excluded.plaid_item_id
    `)

    const accounts = plaidAccounts.map(acc => {
      upsertAccount.run(
        randomUUID(),
        acc.name,
        acc.type,
        acc.balances.current ?? 0,
        acc.account_id,
        item_id
      )
      return { name: acc.name, type: acc.type, balance: acc.balances.current ?? 0 }
    })

    if (isFirst) {
      awardXp('plaid_connected', 'First bank account linked — financial systems online')
    }

    return NextResponse.json({ accounts })
  } catch (error) {
    console.error('Plaid exchange error:', error)
    return NextResponse.json({ error: 'Failed to link account' }, { status: 502 })
  }
}

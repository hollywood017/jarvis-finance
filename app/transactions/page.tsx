export const dynamic = 'force-dynamic'

import { Suspense } from 'react'
import { getDb } from '@/lib/db'
import { PlaidLinkButton } from '@/components/plaid/PlaidLinkButton'
import { AccountsBar } from '@/components/transactions/AccountsBar'
import { TransactionList } from '@/components/transactions/TransactionList'

export default function TransactionsPage() {
  const db = getDb()
  const { c: accountCount } = db.prepare('SELECT COUNT(*) as c FROM accounts').get() as { c: number }
  const transactions = accountCount > 0
    ? db.prepare('SELECT * FROM transactions ORDER BY date DESC LIMIT 200').all() as Transaction[]
    : []
  const accounts = db.prepare('SELECT * FROM accounts ORDER BY name').all() as Account[]

  return (
    <div className="space-y-4">
      <div className="font-mono text-hud-muted text-[9px] tracking-widest">
        TRANSACTIONS // FINANCIAL LEDGER
      </div>
      {accountCount === 0 ? (
        <div className="border border-hud-border rounded p-12 bg-hud-surface flex flex-col items-center gap-4">
          <div className="font-mono text-hud-muted text-[9px] tracking-widest">AWAITING ACCOUNT LINK</div>
          <p className="font-sans text-hud-text text-sm text-center max-w-sm">
            No accounts linked, sir. Connect your bank to begin syncing transactions.
          </p>
          <Suspense fallback={null}>
            <PlaidLinkButton onSuccess={() => { if (typeof window !== 'undefined') window.location.reload() }} />
          </Suspense>
        </div>
      ) : (
        <>
          <AccountsBar accounts={accounts} />
          <TransactionList initialTransactions={transactions} />
        </>
      )}
    </div>
  )
}

interface Transaction {
  id: string; account_id: string; amount: number; merchant: string
  category: string; date: string; notes?: string
}

interface Account {
  id: string; name: string; type: string; balance: number
}

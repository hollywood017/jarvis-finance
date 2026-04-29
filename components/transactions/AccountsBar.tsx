'use client'
import { useState, useEffect } from 'react'
import { PlaidLinkButton } from '@/components/plaid/PlaidLinkButton'

interface Account {
  id: string; name: string; type: string; balance: number
}

export function AccountsBar({ accounts: initial }: { accounts: Account[] }) {
  const [accounts, setAccounts] = useState<Account[]>(initial)
  const [syncing, setSyncing] = useState(false)
  const [syncResult, setSyncResult] = useState<string | null>(null)
  const [showLink, setShowLink] = useState(false)

  // Keep accounts fresh after linking a new institution
  useEffect(() => { setAccounts(initial) }, [initial])

  async function handleSync() {
    setSyncing(true)
    setSyncResult(null)
    try {
      const res = await fetch('/api/plaid/sync', { method: 'POST' })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setSyncResult(`${data.synced} transactions synced`)
      setAccounts(data.accounts)
      window.location.reload()
    } catch (err) {
      setSyncResult(err instanceof Error ? err.message : 'Sync failed')
    } finally {
      setSyncing(false)
    }
  }

  const fmt = (n: number) => '$' + n.toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ',')

  return (
    <div className="border border-hud-border rounded p-3 bg-hud-surface">
      <div className="flex items-center justify-between mb-3">
        <div className="font-mono text-hud-muted text-[9px] tracking-widest">LINKED ACCOUNTS</div>
        <div className="flex items-center gap-3">
          {syncResult && <span className="font-mono text-[9px] text-hud-muted">{syncResult}</span>}
          <button
            onClick={() => setShowLink(v => !v)}
            className="font-mono text-[9px] tracking-widest text-hud-primary border border-hud-border rounded px-3 py-1.5 hover:bg-hud-surface transition-colors"
          >
            + LINK ACCOUNT
          </button>
          <button
            onClick={handleSync}
            disabled={syncing}
            className="font-mono text-[9px] tracking-widest text-hud-bg bg-hud-primary px-3 py-1.5 rounded disabled:opacity-40 hover:opacity-90 transition-opacity"
          >
            {syncing ? 'SYNCING...' : 'SYNC NOW'}
          </button>
        </div>
      </div>

      {showLink && (
        <div className="mb-3">
          <PlaidLinkButton onSuccess={() => { setShowLink(false); window.location.reload() }} />
        </div>
      )}

      <div className="flex gap-3 flex-wrap">
        {accounts.map(a => (
          <div key={a.id} className="border border-hud-border rounded px-3 py-2 bg-hud-bg">
            <div className="font-mono text-[9px] tracking-widest text-hud-muted uppercase">{a.type}</div>
            <div className="font-mono text-xs text-hud-text">{a.name}</div>
            <div className="font-mono text-sm text-hud-primary">{fmt(a.balance)}</div>
          </div>
        ))}
      </div>
    </div>
  )
}

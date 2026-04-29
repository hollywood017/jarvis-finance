'use client'

import { useState } from 'react'

interface Account {
  id: string
  name: string
  type: string
  balance: number
}

export function AccountManager({ accounts: initial }: { accounts: Account[] }) {
  const [accounts, setAccounts] = useState<Account[]>(initial)
  const [name, setName] = useState('')
  const [type, setType] = useState('depository')
  const [balance, setBalance] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) return
    setSubmitting(true)
    try {
      const res = await fetch('/api/accounts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), type, balance: parseFloat(balance) || 0 }),
      })
      if (!res.ok) throw new Error('Failed')
      const account = await res.json()
      setAccounts(prev => [...prev, account])
      setName('')
      setBalance('')
    } catch {
      // silent fail — no UX for errors here
    } finally {
      setSubmitting(false)
    }
  }

  const fmt = (n: number) => '$' + n.toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ',')

  return (
    <div className="border border-hud-border rounded p-4 bg-hud-surface">
      <div className="font-mono text-hud-muted text-[9px] tracking-widest mb-3">
        LINKED ACCOUNTS // MANUAL ENTRY
      </div>

      {accounts.length === 0 ? (
        <p className="font-sans text-hud-muted text-sm mb-4">No accounts linked. Add one below.</p>
      ) : (
        <div className="space-y-1 mb-4">
          {accounts.map(a => (
            <div key={a.id} className="flex justify-between items-center py-1.5 border-b border-hud-border last:border-0">
              <div>
                <span className="font-mono text-[9px] text-hud-primary uppercase">{a.name}</span>
                <span className="font-mono text-[9px] text-hud-muted ml-2">{a.type}</span>
              </div>
              <span className="font-mono text-sm text-hud-text">{fmt(a.balance)}</span>
            </div>
          ))}
        </div>
      )}

      <form onSubmit={handleAdd} className="grid grid-cols-4 gap-2">
        <input
          className="col-span-2 bg-transparent border border-hud-border rounded px-2 py-1.5 font-sans text-sm text-hud-text placeholder:text-hud-muted focus:outline-none focus:border-hud-primary"
          placeholder="Account name"
          value={name}
          onChange={e => setName(e.target.value)}
        />
        <select
          className="bg-hud-surface border border-hud-border rounded px-2 py-1.5 font-mono text-[9px] text-hud-text focus:outline-none focus:border-hud-primary"
          value={type}
          onChange={e => setType(e.target.value)}
        >
          <option value="depository">CHECKING</option>
          <option value="credit">CREDIT</option>
          <option value="investment">INVEST</option>
          <option value="other">OTHER</option>
        </select>
        <input
          className="bg-transparent border border-hud-border rounded px-2 py-1.5 font-sans text-sm text-hud-text placeholder:text-hud-muted focus:outline-none focus:border-hud-primary"
          placeholder="Balance"
          type="number"
          value={balance}
          onChange={e => setBalance(e.target.value)}
        />
        <button
          type="submit"
          disabled={submitting || !name.trim()}
          className="col-span-4 font-mono text-[9px] tracking-widest text-hud-bg bg-hud-primary py-2 rounded disabled:opacity-40 hover:opacity-90 transition-opacity"
        >
          ADD ACCOUNT
        </button>
      </form>
    </div>
  )
}

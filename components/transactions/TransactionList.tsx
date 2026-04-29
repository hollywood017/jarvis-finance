'use client'
import { useState } from 'react'

interface Transaction {
  id: string; account_id: string; amount: number; merchant: string
  category: string; date: string; notes?: string
}

export function TransactionList({ initialTransactions }: { initialTransactions: Transaction[] }) {
  const [transactions, setTransactions] = useState<Transaction[]>(initialTransactions)
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editValue, setEditValue] = useState('')

  // Get unique categories for filter
  const categories = ['all', ...Array.from(new Set(transactions.map(t => t.category))).sort()]

  // Filter
  const filtered = transactions.filter(t => {
    const matchSearch = !search || t.merchant.toLowerCase().includes(search.toLowerCase())
    const matchCat = categoryFilter === 'all' || t.category === categoryFilter
    return matchSearch && matchCat
  })

  async function saveCategory(id: string) {
    const trimmed = editValue.trim()
    if (!trimmed) { setEditingId(null); return }
    await fetch(`/api/transactions/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ category: trimmed }),
    })
    setTransactions(prev => prev.map(t => t.id === id ? { ...t, category: trimmed } : t))
    setEditingId(null)
  }

  const fmt = (n: number) => {
    const abs = Math.abs(n).toFixed(2)
    return (n >= 0 ? '-' : '+') + '$' + abs.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  }
  // Plaid: positive = debit (money out), negative = credit (money in)
  const amountColor = (n: number) => n >= 0 ? 'text-red-400' : 'text-green-400'

  return (
    <div className="border border-hud-border rounded bg-hud-surface">
      {/* Filters */}
      <div className="p-3 border-b border-hud-border flex gap-3 flex-wrap items-center">
        <input
          className="bg-hud-bg border border-hud-border rounded px-3 py-1.5 font-sans text-sm text-hud-text placeholder:text-hud-muted focus:outline-none focus:border-hud-primary w-48"
          placeholder="Search merchant..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <select
          className="bg-hud-bg border border-hud-border rounded px-3 py-1.5 font-mono text-[9px] text-hud-text focus:outline-none focus:border-hud-primary"
          value={categoryFilter}
          onChange={e => setCategoryFilter(e.target.value)}
        >
          {categories.map(c => (
            <option key={c} value={c}>{c === 'all' ? 'ALL CATEGORIES' : c.toUpperCase()}</option>
          ))}
        </select>
        <span className="font-mono text-[9px] text-hud-muted ml-auto">{filtered.length} transactions</span>
      </div>

      {/* Table */}
      {filtered.length === 0 ? (
        <div className="p-8 text-center font-sans text-hud-muted text-sm">No transactions match your filters.</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-hud-border">
                <th className="font-mono text-[9px] tracking-widest text-hud-muted text-left px-4 py-2">DATE</th>
                <th className="font-mono text-[9px] tracking-widest text-hud-muted text-left px-4 py-2">MERCHANT</th>
                <th className="font-mono text-[9px] tracking-widest text-hud-muted text-left px-4 py-2">CATEGORY</th>
                <th className="font-mono text-[9px] tracking-widest text-hud-muted text-right px-4 py-2">AMOUNT</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(t => (
                <tr key={t.id} className="border-b border-hud-border last:border-0 hover:bg-hud-surface transition-colors">
                  <td className="font-mono text-[9px] text-hud-muted px-4 py-2.5">{t.date}</td>
                  <td className="font-sans text-sm text-hud-text px-4 py-2.5">{t.merchant}</td>
                  <td className="px-4 py-2.5">
                    {editingId === t.id ? (
                      <input
                        className="bg-hud-bg border border-hud-primary rounded px-2 py-0.5 font-mono text-[9px] text-hud-text w-32 focus:outline-none"
                        value={editValue}
                        onChange={e => setEditValue(e.target.value)}
                        onBlur={() => saveCategory(t.id)}
                        onKeyDown={e => { if (e.key === 'Enter') saveCategory(t.id); if (e.key === 'Escape') setEditingId(null) }}
                        autoFocus
                      />
                    ) : (
                      <button
                        onClick={() => { setEditingId(t.id); setEditValue(t.category) }}
                        className="font-mono text-[9px] tracking-widest text-hud-muted border border-hud-border rounded px-2 py-0.5 hover:border-hud-primary hover:text-hud-primary transition-colors"
                      >
                        {t.category.toUpperCase()}
                      </button>
                    )}
                  </td>
                  <td className={`font-mono text-sm text-right px-4 py-2.5 ${amountColor(t.amount)}`}>
                    {fmt(t.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

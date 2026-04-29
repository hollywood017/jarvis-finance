'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { GlowBar } from '@/components/hud/GlowBar'
import type { BudgetRow } from '@/lib/budget'

const CURRENT_MONTH = new Date().toISOString().slice(0, 7)

function fmt(n: number) {
  return '$' + n.toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
}

export function BudgetList({ budgets: initial }: { budgets: BudgetRow[] }) {
  const router = useRouter()
  const [budgets, setBudgets] = useState(initial)
  const [adding, setAdding] = useState(false)
  const [category, setCategory] = useState('')
  const [limit, setLimit] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault()
    if (!category || !limit) return
    setLoading(true)
    await fetch('/api/budgets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ category, monthly_limit: Number(limit), month: CURRENT_MONTH }),
    })
    setCategory('')
    setLimit('')
    setAdding(false)
    setLoading(false)
    router.refresh()
    const res = await fetch(`/api/budgets?month=${CURRENT_MONTH}`)
    setBudgets(await res.json())
  }

  async function handleDelete(id: string) {
    await fetch(`/api/budgets/${id}`, { method: 'DELETE' })
    setBudgets(b => b.filter(x => x.id !== id))
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="font-mono text-hud-muted text-[9px] tracking-widest">
          BUDGET SYSTEMS // {CURRENT_MONTH}
        </div>
        <button
          onClick={() => setAdding(a => !a)}
          className="font-mono text-[9px] tracking-widest text-hud-primary border border-hud-border rounded px-2 py-1 hover:bg-hud-surface transition-colors"
        >
          {adding ? 'CANCEL' : '+ ADD'}
        </button>
      </div>

      {adding && (
        <form onSubmit={handleAdd} className="border border-hud-border rounded p-3 bg-hud-surface space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <input
              value={category}
              onChange={e => setCategory(e.target.value)}
              placeholder="Category"
              className="bg-transparent border border-hud-border rounded px-2 py-1 font-mono text-xs text-hud-text placeholder-hud-muted focus:outline-none focus:border-hud-primary"
            />
            <input
              value={limit}
              onChange={e => setLimit(e.target.value)}
              placeholder="Monthly limit"
              type="number"
              min="1"
              className="bg-transparent border border-hud-border rounded px-2 py-1 font-mono text-xs text-hud-text placeholder-hud-muted focus:outline-none focus:border-hud-primary"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="font-mono text-[9px] tracking-widest text-hud-bg bg-hud-primary rounded px-3 py-1 disabled:opacity-50 hover:opacity-90 transition-opacity"
          >
            {loading ? 'SAVING...' : 'SAVE BUDGET'}
          </button>
        </form>
      )}

      {budgets.length === 0 ? (
        <p className="font-sans text-hud-muted text-sm">No budgets for {CURRENT_MONTH}. Add one above.</p>
      ) : (
        <div className="space-y-3">
          {budgets.map(b => {
            const over = b.spent > b.monthly_limit
            const warn = !over && b.spent / b.monthly_limit >= 0.8
            const statusColor = over ? 'text-red-400' : warn ? 'text-amber-400' : 'text-hud-primary'
            return (
              <div key={b.id} className="border border-hud-border rounded p-3 bg-hud-surface space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs tracking-wide text-hud-text uppercase">{b.category}</span>
                  <div className="flex items-center gap-3">
                    <span className={`font-mono text-xs ${statusColor}`}>
                      {fmt(b.spent)} / {fmt(b.monthly_limit)}
                    </span>
                    <button
                      onClick={() => handleDelete(b.id)}
                      className="font-mono text-[9px] text-hud-muted hover:text-red-400 transition-colors"
                    >
                      ✕
                    </button>
                  </div>
                </div>
                <GlowBar value={b.spent} max={b.monthly_limit} height={6} />
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

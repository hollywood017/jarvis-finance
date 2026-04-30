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
  const [proposal, setProposal] = useState<null | {
    monthly_income: number
    monthly_spend: number
    total_budget: number
    surplus: number
    budgets: Array<{ category: string; monthly_limit: number; basis: string }>
  }>(null)
  const [generating, setGenerating] = useState(false)
  const [committing, setCommitting] = useState(false)

  async function handleGenerate() {
    setGenerating(true)
    const res = await fetch('/api/budgets/propose')
    if (res.ok) setProposal(await res.json())
    setGenerating(false)
  }

  async function handleCommit() {
    setCommitting(true)
    const commitRes = await fetch('/api/budgets/propose', { method: 'POST' })
    if (!commitRes.ok) { setCommitting(false); return }
    setProposal(null)
    setCommitting(false)
    const res = await fetch(`/api/budgets?month=${CURRENT_MONTH}`)
    if (res.ok) setBudgets(await res.json())
    router.refresh()
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault()
    if (!category || !limit) return
    setLoading(true)
    const addRes = await fetch('/api/budgets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ category, monthly_limit: Number(limit), month: CURRENT_MONTH }),
    })
    if (!addRes.ok) { setLoading(false); return }
    setCategory('')
    setLimit('')
    setAdding(false)
    setLoading(false)
    router.refresh()
    const res = await fetch(`/api/budgets?month=${CURRENT_MONTH}`)
    if (res.ok) setBudgets(await res.json())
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
        <div className="flex gap-2">
          <button
            onClick={handleGenerate}
            disabled={generating}
            className="font-mono text-[9px] tracking-widest text-hud-primary border border-hud-border rounded px-2 py-1 hover:bg-hud-surface transition-colors disabled:opacity-50"
          >
            {generating ? 'ANALYZING...' : 'GENERATE FROM SPENDING'}
          </button>
          <button
            onClick={() => setAdding(a => !a)}
            className="font-mono text-[9px] tracking-widest text-hud-primary border border-hud-border rounded px-2 py-1 hover:bg-hud-surface transition-colors"
          >
            {adding ? 'CANCEL' : '+ ADD'}
          </button>
        </div>
      </div>

      {proposal && (
        <div className="border border-hud-primary/40 rounded p-3 bg-hud-surface space-y-3">
          <div className="font-mono text-[9px] tracking-widest text-hud-primary">
            JARVIS PROPOSAL // 90-DAY MEDIAN
          </div>
          <div className="grid grid-cols-3 gap-2 font-mono text-[10px] text-hud-muted">
            <div>INCOME/MO: <span className="text-hud-text">{fmt(proposal.monthly_income)}</span></div>
            <div>SPEND/MO: <span className="text-hud-text">{fmt(proposal.monthly_spend)}</span></div>
            <div>BUDGETED: <span className="text-hud-text">{fmt(proposal.total_budget)}</span></div>
          </div>
          {proposal.budgets.length === 0 ? (
            <p className="font-sans text-hud-muted text-xs">No spend history yet. Sync transactions first.</p>
          ) : (
            <div className="space-y-1">
              {proposal.budgets.map(b => (
                <div key={b.category} className="flex justify-between font-mono text-xs">
                  <span className="text-hud-text uppercase">{b.category}</span>
                  <span className="text-hud-primary">{fmt(b.monthly_limit)}</span>
                </div>
              ))}
            </div>
          )}
          <div className="flex gap-2">
            <button
              onClick={handleCommit}
              disabled={committing || proposal.budgets.length === 0}
              className="font-mono text-[9px] tracking-widest text-hud-bg bg-hud-primary rounded px-3 py-1 disabled:opacity-50 hover:opacity-90 transition-opacity"
            >
              {committing ? 'COMMITTING...' : 'COMMIT BUDGET'}
            </button>
            <button
              onClick={() => setProposal(null)}
              className="font-mono text-[9px] tracking-widest text-hud-muted border border-hud-border rounded px-3 py-1 hover:text-hud-text transition-colors"
            >
              DISCARD
            </button>
          </div>
        </div>
      )}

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

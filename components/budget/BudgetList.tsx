'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { GlowBar } from '@/components/hud/GlowBar'
import type { BudgetRow, NWSBreakdown } from '@/lib/budget'

const CURRENT_MONTH = new Date().toISOString().slice(0, 7)

type NWS = 'needs' | 'wants' | 'savings'

const NWS_LABELS: Record<NWS, { label: string; color: string; target: number }> = {
  needs:   { label: 'NEEDS',   color: 'text-blue-400 border-blue-500/40',   target: 50 },
  wants:   { label: 'WANTS',   color: 'text-amber-400 border-amber-500/40', target: 30 },
  savings: { label: 'SAVINGS', color: 'text-green-400 border-green-500/40', target: 20 },
}

const HOUSING_ITEMS = ['Rent', 'Mortgage', 'HOA', 'Renters Insurance', 'Home Insurance', 'Property Tax']

function fmt(n: number) {
  return '$' + n.toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
}

function pctBar(value: number, total: number) {
  if (!total) return 0
  return Math.min((value / total) * 100, 100)
}

function NWSBadge({ nws }: { nws: NWS | null }) {
  if (!nws) return null
  const { label, color } = NWS_LABELS[nws]
  return (
    <span className={`font-mono text-[8px] tracking-widest border rounded px-1 py-0.5 ${color}`}>
      {label}
    </span>
  )
}

function NWSPanel({ breakdown, income }: { breakdown: NWSBreakdown | null; income: number }) {
  if (!breakdown && income <= 0) return null

  const bd = breakdown
  const targets = [
    { key: 'needs' as NWS,   target: income * 0.5 },
    { key: 'wants' as NWS,   target: income * 0.3 },
    { key: 'savings' as NWS, target: income * 0.2 },
  ]

  return (
    <div className="border border-hud-border rounded p-4 bg-hud-surface space-y-3">
      <div className="flex items-center justify-between">
        <div className="font-mono text-hud-muted text-[9px] tracking-widest">50/30/20 RULE // BUDGET SPLIT</div>
        {income > 0 && (
          <span className="font-mono text-[9px] text-hud-muted">INCOME: {fmt(income)}/mo</span>
        )}
      </div>

      {income <= 0 ? (
        <p className="font-sans text-hud-muted text-xs">Sync transactions to calculate income split.</p>
      ) : (
        <div className="space-y-3">
          {targets.map(({ key, target }) => {
            const { label, color } = NWS_LABELS[key]
            const budgeted = bd ? bd[key].budget : 0
            const spent    = bd ? bd[key].spent  : 0
            const pct      = income > 0 ? Math.round((budgeted / income) * 100) : 0
            const targetPct = NWS_LABELS[key].target
            const over = pct > targetPct + 5

            return (
              <div key={key} className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className={`font-mono text-[9px] tracking-widest ${color.split(' ')[0]}`}>
                    {label} <span className="text-hud-muted">({targetPct}%)</span>
                  </span>
                  <div className="flex items-center gap-2 font-mono text-[9px]">
                    <span className="text-hud-muted">BUDGETED</span>
                    <span className={over ? 'text-red-400' : 'text-hud-text'}>{fmt(budgeted)}</span>
                    <span className="text-hud-muted">/</span>
                    <span className="text-hud-muted">{fmt(target)}</span>
                    {over && <span className="text-red-400">▲{pct}%</span>}
                  </div>
                </div>
                {/* Two bars: budgeted vs target */}
                <div className="relative h-2 bg-hud-border rounded overflow-hidden">
                  {/* target marker */}
                  <div
                    className="absolute top-0 bottom-0 w-px bg-hud-muted/60 z-10"
                    style={{ left: `${targetPct}%` }}
                  />
                  {/* budgeted fill */}
                  <div
                    className={`absolute top-0 left-0 h-full rounded transition-all ${over ? 'bg-red-500/60' : 'bg-hud-primary/50'}`}
                    style={{ width: `${pctBar(budgeted, income)}%` }}
                  />
                  {/* spent fill */}
                  <div
                    className="absolute top-0 left-0 h-full rounded opacity-80"
                    style={{
                      width: `${pctBar(spent, income)}%`,
                      background: over ? 'rgba(239,68,68,0.4)' : 'rgba(0,212,255,0.3)',
                    }}
                  />
                </div>
                <div className="font-mono text-[8px] text-hud-muted">
                  Spent {fmt(spent)} of {fmt(target)} target
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export function BudgetList({
  budgets: initial,
  breakdown,
  monthly_income,
}: {
  budgets: BudgetRow[]
  breakdown: NWSBreakdown | null
  monthly_income: number
}) {
  const router = useRouter()
  const [budgets, setBudgets] = useState(initial)
  const [bd, setBd] = useState(breakdown)
  const [adding, setAdding] = useState(false)
  const [addingHousing, setAddingHousing] = useState(false)
  const [category, setCategory] = useState('')
  const [limit, setLimit] = useState('')
  const [housingItem, setHousingItem] = useState('Rent')
  const [housingAmt, setHousingAmt] = useState('')
  const [loading, setLoading] = useState(false)
  const [proposal, setProposal] = useState<null | {
    monthly_income: number
    monthly_spend: number
    total_budget: number
    surplus: number
    budgets: Array<{ category: string; monthly_limit: number; nws: string; basis: string }>
  }>(null)
  const [generating, setGenerating] = useState(false)
  const [committing, setCommitting] = useState(false)

  async function refreshBudgets() {
    const [bRes, bdRes] = await Promise.all([
      fetch(`/api/budgets?month=${CURRENT_MONTH}`),
      fetch(`/api/budgets/breakdown?month=${CURRENT_MONTH}`),
    ])
    if (bRes.ok) setBudgets(await bRes.json())
    if (bdRes.ok) setBd(await bdRes.json())
  }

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
    await refreshBudgets()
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
    await refreshBudgets()
  }

  async function handleAddHousing(e: React.FormEvent) {
    e.preventDefault()
    if (!housingAmt) return
    setLoading(true)
    const addRes = await fetch('/api/budgets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        category: housingItem,
        monthly_limit: Number(housingAmt),
        month: CURRENT_MONTH,
        nws: 'needs',
      }),
    })
    if (!addRes.ok) { setLoading(false); return }
    setHousingAmt('')
    setAddingHousing(false)
    setLoading(false)
    await refreshBudgets()
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/budgets/${id}`, { method: 'DELETE' })
    if (!res.ok) return
    setBudgets(b => b.filter(x => x.id !== id))
    await refreshBudgets()
  }

  const byNWS: Record<NWS, BudgetRow[]> = { needs: [], wants: [], savings: [] }
  const unclassified: BudgetRow[] = []
  for (const b of budgets) {
    const key = b.nws as NWS | null
    if (key && key in byNWS) byNWS[key].push(b)
    else unclassified.push(b)
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="font-mono text-hud-muted text-[9px] tracking-widest">
          BUDGET SYSTEMS // {CURRENT_MONTH}
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => { setAddingHousing(a => !a); setAdding(false) }}
            className="font-mono text-[9px] tracking-widest text-blue-400 border border-blue-500/40 rounded px-2 py-1 hover:bg-blue-500/10 transition-colors"
          >
            🏠 HOUSING
          </button>
          <button
            onClick={handleGenerate}
            disabled={generating}
            className="font-mono text-[9px] tracking-widest text-hud-primary border border-hud-border rounded px-2 py-1 hover:bg-hud-surface transition-colors disabled:opacity-50"
          >
            {generating ? 'ANALYZING...' : 'GENERATE FROM SPENDING'}
          </button>
          <button
            onClick={() => { setAdding(a => !a); setAddingHousing(false) }}
            className="font-mono text-[9px] tracking-widest text-hud-primary border border-hud-border rounded px-2 py-1 hover:bg-hud-surface transition-colors"
          >
            {adding ? 'CANCEL' : '+ ADD'}
          </button>
        </div>
      </div>

      {/* Housing quick-add */}
      {addingHousing && (
        <form onSubmit={handleAddHousing} className="border border-blue-500/40 rounded p-3 bg-hud-surface space-y-2">
          <div className="font-mono text-[9px] tracking-widest text-blue-400 mb-1">
            HOUSING // NEEDS (counts toward 50%)
          </div>
          <div className="grid grid-cols-2 gap-2">
            <select
              value={housingItem}
              onChange={e => setHousingItem(e.target.value)}
              className="bg-transparent border border-hud-border rounded px-2 py-1 font-mono text-xs text-hud-text focus:outline-none focus:border-blue-400"
            >
              {HOUSING_ITEMS.map(h => <option key={h} value={h}>{h}</option>)}
            </select>
            <input
              value={housingAmt}
              onChange={e => setHousingAmt(e.target.value)}
              placeholder="Monthly amount"
              type="number"
              min="1"
              className="bg-transparent border border-hud-border rounded px-2 py-1 font-mono text-xs text-hud-text placeholder-hud-muted focus:outline-none focus:border-blue-400"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={loading}
              className="font-mono text-[9px] tracking-widest text-hud-bg bg-blue-500 rounded px-3 py-1 disabled:opacity-50 hover:opacity-90 transition-opacity"
            >
              {loading ? 'SAVING...' : 'SAVE'}
            </button>
            <button
              type="button"
              onClick={() => setAddingHousing(false)}
              className="font-mono text-[9px] tracking-widest text-hud-muted border border-hud-border rounded px-3 py-1"
            >
              CANCEL
            </button>
          </div>
        </form>
      )}

      {/* 50/30/20 Panel */}
      <NWSPanel breakdown={bd} income={monthly_income} />

      {/* Proposal preview */}
      {proposal && (
        <div className="border border-hud-primary/40 rounded p-3 bg-hud-surface space-y-3">
          <div className="font-mono text-[9px] tracking-widest text-hud-primary">
            JARVIS PROPOSAL // 6-MONTH MEDIAN
          </div>
          <div className="grid grid-cols-3 gap-2 font-mono text-[10px] text-hud-muted">
            <div>INCOME/MO: <span className="text-hud-text">{fmt(proposal.monthly_income)}</span></div>
            <div>SPEND/MO: <span className="text-hud-text">{fmt(proposal.monthly_spend)}</span></div>
            <div>BUDGETED: <span className="text-hud-text">{fmt(proposal.total_budget)}</span></div>
          </div>
          {proposal.budgets.length === 0 ? (
            <p className="font-sans text-hud-muted text-xs">No spend history. Sync transactions first.</p>
          ) : (
            <div className="space-y-1">
              {proposal.budgets.map(b => (
                <div key={b.category} className="flex items-center justify-between font-mono text-xs">
                  <div className="flex items-center gap-2">
                    <span className="text-hud-text uppercase">{b.category}</span>
                    <NWSBadge nws={b.nws as NWS} />
                  </div>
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

      {/* Custom budget add */}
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

      {/* Budget rows grouped by NWS */}
      {budgets.length === 0 ? (
        <p className="font-sans text-hud-muted text-sm">No budgets for {CURRENT_MONTH}. Add one above or click GENERATE.</p>
      ) : (
        <div className="space-y-4">
          {(['needs', 'wants', 'savings'] as NWS[]).map(nwsKey => {
            const rows = byNWS[nwsKey]
            if (rows.length === 0) return null
            const { label, color } = NWS_LABELS[nwsKey]
            return (
              <div key={nwsKey} className="space-y-2">
                <div className={`font-mono text-[9px] tracking-widest ${color.split(' ')[0]}`}>
                  {label} // {NWS_LABELS[nwsKey].target}%
                </div>
                {rows.map(b => {
                  const over = b.spent > b.monthly_limit
                  const warn = !over && b.spent / b.monthly_limit >= 0.8
                  const statusColor = over ? 'text-red-400' : warn ? 'text-amber-400' : 'text-hud-text'
                  return (
                    <div key={b.id} className="border border-hud-border rounded p-3 bg-hud-surface space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs tracking-wide text-hud-text uppercase">{b.category}</span>
                          <NWSBadge nws={b.nws} />
                        </div>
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
            )
          })}
          {/* Unclassified */}
          {unclassified.length > 0 && (
            <div className="space-y-2">
              <div className="font-mono text-[9px] tracking-widest text-hud-muted">UNCLASSIFIED</div>
              {unclassified.map(b => {
                const over = b.spent > b.monthly_limit
                const warn = !over && b.spent / b.monthly_limit >= 0.8
                const statusColor = over ? 'text-red-400' : warn ? 'text-amber-400' : 'text-hud-text'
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
      )}
    </div>
  )
}

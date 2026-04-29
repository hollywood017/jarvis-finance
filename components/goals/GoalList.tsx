'use client'

import { useState } from 'react'
import { GlowBar } from '@/components/hud/GlowBar'
import type { GoalRow } from '@/lib/goals'

type Tab = 'all' | 'short' | 'long'

function fmt(n: number) {
  return '$' + n.toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
}

function pct(saved: number, target: number) {
  if (target <= 0) return 0
  return Math.min(Math.round((saved / target) * 100), 100)
}

export function GoalList({ goals: initial }: { goals: GoalRow[] }) {
  const [goals, setGoals] = useState(initial)
  const [tab, setTab] = useState<Tab>('all')
  const [adding, setAdding] = useState(false)
  const [loading, setLoading] = useState(false)
  const [contributing, setContributing] = useState<string | null>(null)

  const [name, setName] = useState('')
  const [emoji, setEmoji] = useState('🎯')
  const [target, setTarget] = useState('')
  const [term, setTerm] = useState<'short' | 'long'>('short')
  const [category, setCategory] = useState('General')
  const [contributeAmt, setContributeAmt] = useState('')

  const filtered = goals.filter(g => tab === 'all' || g.term === tab)

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault()
    if (!name || !target) return
    setLoading(true)
    const res = await fetch('/api/goals', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, emoji, target_amount: Number(target), term, category }),
    })
    const newGoal = await res.json()
    setGoals(g => [newGoal, ...g])
    setName('')
    setEmoji('🎯')
    setTarget('')
    setTerm('short')
    setCategory('General')
    setAdding(false)
    setLoading(false)
  }

  async function handleContribute(id: string) {
    const amt = Number(contributeAmt)
    if (!amt || amt <= 0) return
    await fetch(`/api/goals/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'contribute', amount: amt }),
    })
    setGoals(g =>
      g.map(goal => goal.id === id ? { ...goal, saved_amount: goal.saved_amount + amt } : goal)
    )
    setContributing(null)
    setContributeAmt('')
  }

  async function handleComplete(id: string) {
    await fetch(`/api/goals/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'complete' }),
    })
    setGoals(g =>
      g.map(goal => goal.id === id ? { ...goal, completed_at: new Date().toISOString() } : goal)
    )
  }

  async function handleDelete(id: string) {
    await fetch(`/api/goals/${id}`, { method: 'DELETE' })
    setGoals(g => g.filter(goal => goal.id !== id))
  }

  const TABS: { key: Tab; label: string }[] = [
    { key: 'all', label: 'ALL' },
    { key: 'short', label: 'SHORT-TERM' },
    { key: 'long', label: 'LONG-TERM' },
  ]

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="font-mono text-hud-muted text-[9px] tracking-widest">
          OBJECTIVES // SAVINGS GOALS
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
              value={emoji}
              onChange={e => setEmoji(e.target.value)}
              placeholder="Emoji"
              maxLength={2}
              className="bg-transparent border border-hud-border rounded px-2 py-1 font-mono text-xs text-hud-text placeholder-hud-muted focus:outline-none focus:border-hud-primary"
            />
            <input
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Goal name"
              className="bg-transparent border border-hud-border rounded px-2 py-1 font-mono text-xs text-hud-text placeholder-hud-muted focus:outline-none focus:border-hud-primary"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input
              value={target}
              onChange={e => setTarget(e.target.value)}
              placeholder="Target amount"
              type="number"
              min="1"
              className="bg-transparent border border-hud-border rounded px-2 py-1 font-mono text-xs text-hud-text placeholder-hud-muted focus:outline-none focus:border-hud-primary"
            />
            <input
              value={category}
              onChange={e => setCategory(e.target.value)}
              placeholder="Category"
              className="bg-transparent border border-hud-border rounded px-2 py-1 font-mono text-xs text-hud-text placeholder-hud-muted focus:outline-none focus:border-hud-primary"
            />
          </div>
          <div className="flex gap-2 items-center">
            <select
              value={term}
              onChange={e => setTerm(e.target.value as 'short' | 'long')}
              className="bg-transparent border border-hud-border rounded px-2 py-1 font-mono text-xs text-hud-text focus:outline-none focus:border-hud-primary"
            >
              <option value="short">Short-term</option>
              <option value="long">Long-term</option>
            </select>
            <button
              type="submit"
              disabled={loading}
              className="font-mono text-[9px] tracking-widest text-hud-bg bg-hud-primary rounded px-3 py-1 disabled:opacity-50 hover:opacity-90 transition-opacity"
            >
              {loading ? 'SAVING...' : 'SAVE GOAL'}
            </button>
          </div>
        </form>
      )}

      <div className="flex gap-1">
        {TABS.map(t => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`font-mono text-[9px] tracking-widest px-2 py-1 rounded border transition-colors ${
              tab === t.key
                ? 'border-hud-primary text-hud-primary bg-hud-surface'
                : 'border-hud-border text-hud-muted hover:text-hud-text'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <p className="font-sans text-hud-muted text-sm">No goals found. Add one above.</p>
      ) : (
        <div className="space-y-3">
          {filtered.map(g => {
            const done = g.completed_at !== null
            return (
              <div
                key={g.id}
                className={`border rounded p-3 space-y-2 transition-colors ${
                  done
                    ? 'border-green-500/40 bg-green-950/20'
                    : 'border-hud-border bg-hud-surface'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-base">{g.emoji}</span>
                    <div>
                      <div className="font-mono text-xs tracking-wide text-hud-text uppercase">{g.name}</div>
                      <div className="font-mono text-[9px] tracking-widest text-hud-muted uppercase">{g.category} {'// '}{g.term}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {done && (
                      <span className="font-mono text-[9px] tracking-widest text-green-400 border border-green-500/40 rounded px-1 py-0.5">
                        COMPLETE
                      </span>
                    )}
                    <span className="font-mono text-xs text-hud-text">
                      {fmt(g.saved_amount)} / {fmt(g.target_amount)}
                    </span>
                    <span className="font-mono text-[9px] text-hud-muted">
                      {pct(g.saved_amount, g.target_amount)}%
                    </span>
                    {!done && (
                      <button
                        onClick={() => setContributing(contributing === g.id ? null : g.id)}
                        className="font-mono text-[9px] text-hud-primary hover:opacity-80 transition-opacity"
                        title="Contribute"
                      >
                        +$
                      </button>
                    )}
                    {!done && (
                      <button
                        onClick={() => handleComplete(g.id)}
                        className="font-mono text-[9px] text-green-400 hover:opacity-80 transition-opacity"
                        title="Mark complete"
                      >
                        ✓
                      </button>
                    )}
                    <button
                      onClick={() => handleDelete(g.id)}
                      className="font-mono text-[9px] text-hud-muted hover:text-red-400 transition-colors"
                    >
                      ✕
                    </button>
                  </div>
                </div>

                <GlowBar value={g.saved_amount} max={g.target_amount} height={6} />

                {contributing === g.id && (
                  <div className="flex gap-2 items-center pt-1">
                    <input
                      value={contributeAmt}
                      onChange={e => setContributeAmt(e.target.value)}
                      placeholder="Amount"
                      type="number"
                      min="1"
                      className="bg-transparent border border-hud-border rounded px-2 py-1 font-mono text-xs text-hud-text placeholder-hud-muted focus:outline-none focus:border-hud-primary w-32"
                    />
                    <button
                      onClick={() => handleContribute(g.id)}
                      className="font-mono text-[9px] tracking-widest text-hud-bg bg-hud-primary rounded px-3 py-1 hover:opacity-90 transition-opacity"
                    >
                      CONTRIBUTE
                    </button>
                    <button
                      onClick={() => { setContributing(null); setContributeAmt('') }}
                      className="font-mono text-[9px] text-hud-muted hover:text-hud-text"
                    >
                      CANCEL
                    </button>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

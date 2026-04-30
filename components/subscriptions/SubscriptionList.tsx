'use client'

import { useState } from 'react'
import type { SubscriptionRow } from '@/lib/subscriptions'

function intervalLabel(days: number) {
  if (days === 30) return 'MONTHLY'
  if (days === 365) return 'YEARLY'
  return `${days}D`
}

function fmt(n: number) {
  return '$' + n.toFixed(2)
}

function monthlyEquivalent(amount: number, intervalDays: number) {
  return (amount / intervalDays) * 30
}

function annualEquivalent(amount: number, intervalDays: number) {
  return (amount / intervalDays) * 365
}

function daysSince(iso: string | null) {
  if (!iso) return null
  return Math.floor((Date.now() - new Date(iso).getTime()) / (1000 * 60 * 60 * 24))
}

export function SubscriptionList({ subscriptions: initial }: { subscriptions: SubscriptionRow[] }) {
  const [subs, setSubs] = useState(initial)
  const [adding, setAdding] = useState(false)
  const [merchant, setMerchant] = useState('')
  const [amount, setAmount] = useState('')
  const [intervalDays, setIntervalDays] = useState('30')
  const [loading, setLoading] = useState(false)
  const [scanning, setScanning] = useState(false)
  const [scanMsg, setScanMsg] = useState<string | null>(null)

  async function handleScan(institution?: string) {
    setScanning(true)
    setScanMsg(null)
    const res = await fetch('/api/subscriptions/scan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(institution ? { institution } : {}),
    })
    const data = await res.json()
    if (!res.ok) {
      setScanMsg(data.error ?? 'Scan failed')
    } else {
      setScanMsg(`+${data.detected} new subscription${data.detected !== 1 ? 's' : ''} detected from ${data.institution}`)
      // Refresh list
      const listRes = await fetch('/api/subscriptions')
      if (listRes.ok) setSubs(await listRes.json())
    }
    setScanning(false)
  }

  const totalMonthly = subs.reduce((sum, s) => sum + monthlyEquivalent(s.amount, s.interval_days), 0)

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault()
    if (!merchant || !amount) return
    setLoading(true)
    const res = await fetch('/api/subscriptions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ merchant, amount: Number(amount), interval_days: Number(intervalDays) }),
    })
    const sub = await res.json()
    setSubs(s => [...s, sub].sort((a, b) => b.amount - a.amount))
    setMerchant('')
    setAmount('')
    setIntervalDays('30')
    setAdding(false)
    setLoading(false)
  }

  async function handleToggleFlag(id: string) {
    await fetch(`/api/subscriptions/${id}`, { method: 'PATCH' })
    setSubs(s => s.map(x => x.id === id ? { ...x, flagged: x.flagged ? 0 : 1 } : x))
  }

  async function handleDelete(id: string) {
    await fetch(`/api/subscriptions/${id}`, { method: 'DELETE' })
    setSubs(s => s.filter(x => x.id !== id))
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="font-mono text-hud-muted text-[9px] tracking-widest">SUBSCRIPTION AUDIT</div>
        <div className="flex gap-2">
          <button
            onClick={() => handleScan('capital one')}
            disabled={scanning}
            title="Scan Capital One transactions for recurring charges"
            className="font-mono text-[9px] tracking-widest text-amber-400 border border-amber-500/40 rounded px-2 py-1 hover:bg-amber-500/10 transition-colors disabled:opacity-50"
          >
            {scanning ? 'SCANNING...' : 'SCAN CAPITAL ONE'}
          </button>
          <button
            onClick={() => handleScan()}
            disabled={scanning}
            title="Deep scan all accounts for recurring charges"
            className="font-mono text-[9px] tracking-widest text-hud-primary border border-hud-border rounded px-2 py-1 hover:bg-hud-surface transition-colors disabled:opacity-50"
          >
            {scanning ? 'SCANNING...' : 'DEEP SCAN ALL'}
          </button>
          <button
            onClick={() => setAdding(a => !a)}
            className="font-mono text-[9px] tracking-widest text-hud-primary border border-hud-border rounded px-2 py-1 hover:bg-hud-surface transition-colors"
          >
            {adding ? 'CANCEL' : '+ ADD'}
          </button>
        </div>
      </div>

      {scanMsg && (
        <div className="font-mono text-[9px] tracking-widest text-hud-primary border border-hud-primary/30 rounded p-2">
          {scanMsg}
        </div>
      )}

      {/* Summary tile */}
      <div className="border border-hud-border rounded p-3 bg-hud-surface flex justify-between items-center">
        <span className="font-mono text-hud-muted text-[9px] tracking-widest">MONTHLY RECURRING</span>
        <span className="font-mono text-hud-primary text-sm" style={{ textShadow: '0 0 10px #00d4ff50' }}>
          {fmt(totalMonthly)}
        </span>
      </div>

      {adding && (
        <form onSubmit={handleAdd} className="border border-hud-border rounded p-3 bg-hud-surface space-y-2">
          <div className="grid grid-cols-3 gap-2">
            <input
              value={merchant}
              onChange={e => setMerchant(e.target.value)}
              placeholder="Merchant"
              className="bg-transparent border border-hud-border rounded px-2 py-1 font-mono text-xs text-hud-text placeholder-hud-muted focus:outline-none focus:border-hud-primary"
            />
            <input
              value={amount}
              onChange={e => setAmount(e.target.value)}
              placeholder="Amount"
              type="number"
              min="0.01"
              step="0.01"
              className="bg-transparent border border-hud-border rounded px-2 py-1 font-mono text-xs text-hud-text placeholder-hud-muted focus:outline-none focus:border-hud-primary"
            />
            <select
              value={intervalDays}
              onChange={e => setIntervalDays(e.target.value)}
              className="bg-hud-bg border border-hud-border rounded px-2 py-1 font-mono text-xs text-hud-text focus:outline-none focus:border-hud-primary"
            >
              <option value="30">Monthly</option>
              <option value="365">Yearly</option>
              <option value="7">Weekly</option>
              <option value="14">Biweekly</option>
            </select>
          </div>
          <button
            type="submit"
            disabled={loading}
            className="font-mono text-[9px] tracking-widest text-hud-bg bg-hud-primary rounded px-3 py-1 disabled:opacity-50 hover:opacity-90 transition-opacity"
          >
            {loading ? 'SAVING...' : 'SAVE SUBSCRIPTION'}
          </button>
        </form>
      )}

      {subs.length === 0 ? (
        <p className="font-sans text-hud-muted text-sm">No subscriptions tracked. Add one above.</p>
      ) : (
        <div className="space-y-2">
          {subs.map(s => (
            <div
              key={s.id}
              className={`border rounded p-3 flex items-center justify-between transition-colors ${
                s.flagged ? 'border-amber-500/30 bg-amber-500/5' : 'border-hud-border bg-hud-surface'
              }`}
            >
              <div className="flex items-center gap-3">
                {s.flagged ? (
                  <span className="font-mono text-[9px] tracking-widest text-amber-400 border border-amber-500/30 rounded px-1">
                    ⚑ FLAGGED
                  </span>
                ) : null}
                <span className="font-mono text-xs text-hud-text uppercase">{s.merchant}</span>
                <span className="font-mono text-[9px] tracking-widest text-hud-muted border border-hud-border rounded px-1">
                  {intervalLabel(s.interval_days)}
                </span>
              </div>
              <div className="flex items-center gap-3">
                {(() => {
                  const age = daysSince(s.last_active)
                  const dormant = age !== null && age > 60
                  return (
                    <div className="flex flex-col items-end gap-0.5">
                      <span className="font-mono text-xs text-hud-primary">{fmt(s.amount)}</span>
                      <span className="font-mono text-[8px] tracking-widest text-hud-muted">
                        {fmt(annualEquivalent(s.amount, s.interval_days))}/YR
                        {age !== null && (
                          <span className={dormant ? ' text-amber-400' : ''}> · {age}D AGO</span>
                        )}
                      </span>
                    </div>
                  )
                })()}
                <button
                  onClick={() => handleToggleFlag(s.id)}
                  title={s.flagged ? 'Unflag' : 'Flag'}
                  className={`font-mono text-[9px] transition-colors ${s.flagged ? 'text-amber-400 hover:text-hud-muted' : 'text-hud-muted hover:text-amber-400'}`}
                >
                  ⚑
                </button>
                <button
                  onClick={() => handleDelete(s.id)}
                  className="font-mono text-[9px] text-hud-muted hover:text-red-400 transition-colors"
                >
                  ✕
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

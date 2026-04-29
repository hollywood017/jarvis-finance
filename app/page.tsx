export const dynamic = 'force-dynamic'

import { redirect } from 'next/navigation'
import { HudTile } from '@/components/hud/HudTile'
import { GlowBar } from '@/components/hud/GlowBar'
import { getBudgetsWithSpend } from '@/lib/budget'
import { getGoals } from '@/lib/goals'
import { getDb } from '@/lib/db'
import { MorningBriefing } from '@/components/jarvis/MorningBriefing'
import { XpReactor } from '@/components/hud/XpReactor'

const CURRENT_MONTH = new Date().toISOString().slice(0, 7)

function fmt(n: number) {
  const sign = n < 0 ? '-' : ''
  const abs = Math.abs(n).toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  return sign + '$' + abs
}

export default function DashboardPage() {
  const db = getDb()
  const onboardingDone = db.prepare("SELECT value FROM settings WHERE key='onboarding_complete'").get()
  if (!onboardingDone) {
    redirect('/onboarding')
  }

  const budgets = getBudgetsWithSpend(CURRENT_MONTH).slice(0, 3)
  const goals = getGoals().filter(g => !g.completed_at).slice(0, 3)

  const netWorthRow = db.prepare(`
    SELECT COALESCE(SUM(CASE
      WHEN type IN ('credit','loan') THEN -balance
      ELSE balance
    END), 0) AS total FROM accounts
  `).get() as { total: number }
  const spendRow = db.prepare(
    `SELECT COALESCE(SUM(amount), 0) AS total FROM transactions WHERE date LIKE ? || '-%' AND amount > 0`
  ).get(CURRENT_MONTH) as { total: number }
  const incomeRow = db.prepare(
    `SELECT COALESCE(SUM(-amount), 0) AS total FROM transactions WHERE date LIKE ? || '-%' AND amount < 0`
  ).get(CURRENT_MONTH) as { total: number }
  const savedThisMonth = incomeRow.total - spendRow.total

  const subRow = db.prepare(
    `SELECT COUNT(*) as total, COALESCE(SUM(amount), 0) as monthly_cost FROM subscriptions WHERE flagged = 0`
  ).get() as { total: number; monthly_cost: number }

  return (
    <div className="space-y-5">
      <MorningBriefing />

      {/* Stat tiles */}
      <div className="grid grid-cols-4 gap-3">
        <HudTile
          label="Net Worth"
          value={netWorthRow.total !== 0 ? fmt(netWorthRow.total) : '—'}
          sub={netWorthRow.total !== 0 ? 'Linked accounts' : 'Connect accounts'}
        />
        <HudTile label="Monthly Spend" value={fmt(spendRow.total)} sub={CURRENT_MONTH} />
        <HudTile label="Saved" value={fmt(savedThisMonth)} sub="This month" />
        <HudTile label="Saver Protocol">
          <XpReactor />
        </HudTile>
      </div>

      {/* Subscription alert banner */}
      {subRow.total > 0 && (
        <div className="flex items-center justify-between border border-amber-500/40 rounded p-3 bg-amber-500/5">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[9px] tracking-widest text-amber-400">SUBSCRIPTION AUDIT //</span>
            <span className="font-sans text-sm text-hud-text">
              {subRow.total} active · ${subRow.monthly_cost.toFixed(0)}/mo
            </span>
          </div>
          <a
            href="/subscriptions"
            className="font-mono text-[9px] tracking-widest text-amber-400 border border-amber-500/40 rounded px-3 py-1 hover:bg-amber-500/10 transition-colors"
          >
            REVIEW
          </a>
        </div>
      )}

      {/* Goals + Budget panels */}
      <div className="grid grid-cols-2 gap-3">
        <div className="border border-hud-border rounded p-4 bg-hud-surface space-y-3">
          <div className="font-mono text-hud-muted text-[9px] tracking-widest">OBJECTIVES // SAVINGS GOALS</div>
          {goals.length === 0 ? (
            <p className="font-sans text-hud-muted text-sm">No active goals. Configure in /goals.</p>
          ) : (
            <div className="space-y-2">
              {goals.map(g => (
                <div key={g.id} className="space-y-1">
                  <div className="flex justify-between items-center">
                    <span className="font-mono text-[9px] tracking-widest text-hud-muted uppercase">
                      {g.emoji} {g.name}
                    </span>
                    <span className="font-mono text-[9px] text-hud-text">
                      {fmt(g.saved_amount)} / {fmt(g.target_amount)}
                    </span>
                  </div>
                  <GlowBar value={g.saved_amount} max={g.target_amount} height={4} />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="border border-hud-border rounded p-4 bg-hud-surface space-y-3">
          <div className="font-mono text-hud-muted text-[9px] tracking-widest">BUDGET STATUS</div>
          {budgets.length === 0 ? (
            <p className="font-sans text-hud-muted text-sm">No budgets set. Configure in /budget.</p>
          ) : (
            <div className="space-y-2">
              {budgets.map(b => (
                <div key={b.id} className="space-y-1">
                  <div className="flex justify-between items-center">
                    <span className="font-mono text-[9px] tracking-widest text-hud-muted uppercase">{b.category}</span>
                    <span className="font-mono text-[9px] text-hud-text">{fmt(b.spent)} / {fmt(b.monthly_limit)}</span>
                  </div>
                  <GlowBar value={b.spent} max={b.monthly_limit} height={4} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

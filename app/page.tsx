import { HudTile } from '@/components/hud/HudTile'
import { GlowBar } from '@/components/hud/GlowBar'
import { getBudgetsWithSpend } from '@/lib/budget'
import { getGoals } from '@/lib/goals'
import { getDb } from '@/lib/db'
import { MorningBriefing } from '@/components/jarvis/MorningBriefing'
import { XpReactor } from '@/components/hud/XpReactor'

const CURRENT_MONTH = new Date().toISOString().slice(0, 7)

function fmt(n: number) {
  return '$' + n.toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
}

export default function DashboardPage() {
  const budgets = getBudgetsWithSpend(CURRENT_MONTH).slice(0, 3)
  const goals = getGoals().filter(g => !g.completed_at).slice(0, 3)

  const db = getDb()

  const netWorthRow = db.prepare('SELECT COALESCE(SUM(balance), 0) AS total FROM accounts').get() as { total: number }
  const spendRow = db.prepare(
    `SELECT COALESCE(SUM(ABS(amount)), 0) AS total FROM transactions WHERE date LIKE ? || '-%' AND amount < 0`
  ).get(CURRENT_MONTH) as { total: number }
  const incomeRow = db.prepare(
    `SELECT COALESCE(SUM(amount), 0) AS total FROM transactions WHERE date LIKE ? || '-%' AND amount > 0`
  ).get(CURRENT_MONTH) as { total: number }
  const savedThisMonth = incomeRow.total - spendRow.total

  return (
    <div className="space-y-5">
      <MorningBriefing />

      {/* Stat tiles */}
      <div className="grid grid-cols-4 gap-3">
        <HudTile
          label="Net Worth"
          value={netWorthRow.total > 0 ? fmt(netWorthRow.total) : '—'}
          sub={netWorthRow.total > 0 ? 'Linked accounts' : 'Connect accounts'}
        />
        <HudTile label="Monthly Spend" value={fmt(spendRow.total)} sub={CURRENT_MONTH} />
        <HudTile label="Saved" value={fmt(savedThisMonth)} sub="This month" />
        <HudTile label="Saver Protocol">
          <XpReactor />
        </HudTile>
      </div>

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

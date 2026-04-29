import { HudTile } from '@/components/hud/HudTile'
import { ArcReactor } from '@/components/hud/ArcReactor'
import { GlowBar } from '@/components/hud/GlowBar'
import { getBudgetsWithSpend } from '@/lib/budget'
import { getGoals } from '@/lib/goals'

const CURRENT_MONTH = new Date().toISOString().slice(0, 7)

function fmt(n: number) {
  return '$' + n.toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
}

export default function DashboardPage() {
  const budgets = getBudgetsWithSpend(CURRENT_MONTH).slice(0, 3)
  const goals = getGoals().filter(g => !g.completed_at).slice(0, 3)

  return (
    <div className="space-y-5">
      {/* Jarvis briefing — populated in Phase 5 */}
      <div className="bg-hud-surface border border-hud-border rounded p-4">
        <div className="font-mono text-hud-muted text-[9px] tracking-widest mb-3">
          JARVIS // MORNING BRIEFING
        </div>
        <p className="font-sans text-hud-text text-sm leading-relaxed">
          Financial systems initializing. Connect your accounts to begin, sir.
        </p>
      </div>

      {/* Stat tiles */}
      <div className="grid grid-cols-4 gap-3">
        <HudTile label="Net Worth" value="—" sub="Connect accounts" />
        <HudTile label="Monthly Spend" value="—" sub="No data yet" />
        <HudTile label="Saved" value="—" sub="No data yet" />
        <HudTile label="Saver Protocol">
          <ArcReactor level={1} xp={0} xpToNext={500} />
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

import { HudTile } from '@/components/hud/HudTile'
import { ArcReactor } from '@/components/hud/ArcReactor'

export default function DashboardPage() {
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
        <div className="border border-hud-border rounded p-4 bg-hud-surface">
          <div className="font-mono text-hud-muted text-[9px] tracking-widest mb-3">
            OBJECTIVES // SAVINGS GOALS
          </div>
          <p className="font-sans text-hud-muted text-sm">
            No goals configured. Add your first goal in Phase 4.
          </p>
        </div>
        <div className="border border-hud-border rounded p-4 bg-hud-surface">
          <div className="font-mono text-hud-muted text-[9px] tracking-widest mb-3">
            BUDGET STATUS
          </div>
          <p className="font-sans text-hud-muted text-sm">
            No budgets set. Configure in Phase 3.
          </p>
        </div>
      </div>
    </div>
  )
}

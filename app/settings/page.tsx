import { getRecentMemories } from '@/lib/jarvis'
import { getXpSummary } from '@/lib/xp'
import { getDb } from '@/lib/db'
import { ArcReactor } from '@/components/hud/ArcReactor'
import { MemoryLog } from '@/components/settings/MemoryLog'
import { AccountManager } from '@/components/settings/AccountManager'
import { AnalysisPanel } from '@/components/settings/AnalysisPanel'
import { VoicePanel } from '@/components/settings/VoicePanel'

export default function SettingsPage() {
  const memories = getRecentMemories(50)
  const xp = getXpSummary()
  const db = getDb()
  const accounts = db.prepare('SELECT * FROM accounts ORDER BY name').all() as Array<{
    id: string; name: string; type: string; balance: number
  }>

  const fmt = (n: number) => '$' + n.toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ',')

  return (
    <div className="space-y-5">
      <div className="font-mono text-hud-muted text-[9px] tracking-widest">
        SYSTEM SETTINGS // JARVIS CONFIGURATION
      </div>

      <div className="grid grid-cols-3 gap-4">
        <VoicePanel />

        {/* XP Status — server-rendered */}
        <div className="border border-hud-border rounded p-4 bg-hud-surface">
          <div className="font-mono text-hud-muted text-[9px] tracking-widest mb-3">
            SAVER PROTOCOL // XP STATUS
          </div>
          <div className="flex items-center gap-4">
            <ArcReactor level={xp.level} xp={xp.xpIntoLevel} xpToNext={xp.xpToNext} size={64} />
            <div>
              <div className="font-mono text-hud-primary text-lg">
                {xp.totalXp.toLocaleString()} XP
              </div>
              <div className="font-mono text-hud-muted text-[9px]">
                LEVEL {xp.level} // {xp.xpIntoLevel} / {xp.xpToNext} TO NEXT
              </div>
            </div>
          </div>
        </div>

        <AnalysisPanel />
      </div>

      <MemoryLog memories={memories} />

      <AccountManager accounts={accounts} />
    </div>
  )
}

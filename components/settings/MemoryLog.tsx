'use client'

import { useState } from 'react'
import type { JarvisMemory } from '@/lib/jarvis'

const TYPES = ['all', 'observation', 'habit', 'warning', 'achievement'] as const

const TYPE_COLORS: Record<string, string> = {
  warning: 'text-amber-400 border-amber-400',
  achievement: 'text-hud-primary border-hud-primary',
  habit: 'text-hud-muted border-hud-muted',
  observation: 'text-hud-muted border-hud-muted',
}

export function MemoryLog({ memories }: { memories: JarvisMemory[] }) {
  const [filter, setFilter] = useState<string>('all')

  const filtered = filter === 'all' ? memories : memories.filter(m => m.type === filter)

  return (
    <div className="border border-hud-border rounded p-4 bg-hud-surface">
      <div className="font-mono text-hud-muted text-[9px] tracking-widest mb-3">
        JARVIS // MEMORY LOG ({memories.length} observations)
      </div>

      {/* Filter chips */}
      <div className="flex gap-2 flex-wrap mb-4">
        {TYPES.map(t => (
          <button
            key={t}
            onClick={() => setFilter(t)}
            className={`font-mono text-[9px] tracking-widest border rounded px-3 py-1 transition-colors ${
              filter === t
                ? 'bg-hud-primary text-hud-bg border-hud-primary'
                : 'text-hud-muted border-hud-border hover:border-hud-primary hover:text-hud-primary'
            }`}
          >
            {t.toUpperCase()}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <p className="font-sans text-hud-muted text-sm">
          {memories.length === 0
            ? 'No observations yet. Run month-end analysis to populate memory.'
            : 'No observations match this filter.'}
        </p>
      ) : (
        <div className="space-y-2">
          {filtered.map(m => (
            <div key={m.id} className="flex gap-3 items-start py-2 border-b border-hud-border last:border-0">
              <div className="font-mono text-[9px] text-hud-muted w-16 shrink-0">{m.month}</div>
              <div className={`font-mono text-[9px] border rounded px-2 py-0.5 shrink-0 ${TYPE_COLORS[m.type] ?? 'text-hud-muted border-hud-muted'}`}>
                {m.type.toUpperCase()}
              </div>
              <div className="font-sans text-sm text-hud-text">{m.content}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

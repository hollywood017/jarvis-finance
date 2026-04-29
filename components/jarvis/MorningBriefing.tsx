'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

interface BriefingData {
  briefing: string
  chips: string[]
}

const FALLBACK: BriefingData = {
  briefing: 'Financial systems initializing. Standing by, sir.',
  chips: ['Review budgets', 'Check goals', 'View subscriptions'],
}

export function MorningBriefing() {
  const [data, setData] = useState<BriefingData | null>(null)
  const router = useRouter()

  useEffect(() => {
    fetch('/api/jarvis/briefing')
      .then(r => r.json())
      .then((d: BriefingData) => setData(d))
      .catch(() => setData(FALLBACK))
  }, [])

  function handleChip(chip: string) {
    router.push(`/jarvis?q=${encodeURIComponent(chip)}`)
  }

  const display = data ?? FALLBACK

  return (
    <div className="bg-hud-surface border border-hud-border rounded p-4">
      <div className="font-mono text-hud-muted text-[9px] tracking-widest mb-3">
        JARVIS // MORNING BRIEFING
      </div>

      <p className="font-sans text-hud-text text-sm leading-relaxed mb-3">
        {!data ? (
          <span className="animate-pulse text-hud-muted">INITIALIZING FINANCIAL SYSTEMS...</span>
        ) : (
          display.briefing
        )}
      </p>

      <div className="flex gap-2 flex-wrap">
        {display.chips.map((chip, i) => (
          <button
            key={i}
            onClick={() => handleChip(chip)}
            className="font-mono text-[9px] tracking-widest border border-hud-border rounded px-3 py-1 text-hud-primary hover:bg-hud-surface hover:border-hud-primary transition-colors"
          >
            {chip}
          </button>
        ))}
      </div>
    </div>
  )
}

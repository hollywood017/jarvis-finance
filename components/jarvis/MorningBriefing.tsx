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
  const [muted, setMuted] = useState(false)
  const router = useRouter()

  useEffect(() => {
    const voiceEnabled = localStorage.getItem('jarvis_voice_enabled') !== 'false'
    setMuted(!voiceEnabled)

    fetch('/api/jarvis/briefing')
      .then(r => r.json())
      .then((d: BriefingData) => {
        setData(d)
        if (voiceEnabled && typeof window !== 'undefined' && window.speechSynthesis) {
          const utter = new SpeechSynthesisUtterance(d.briefing)
          utter.rate = 0.9
          utter.pitch = 0.95
          // Prefer en-GB voice
          const voices = window.speechSynthesis.getVoices()
          const gb = voices.find(v => v.lang === 'en-GB')
          if (gb) utter.voice = gb
          window.speechSynthesis.speak(utter)
        }
      })
      .catch(() => setData(FALLBACK))
  }, [])

  function toggleMute() {
    const next = !muted
    setMuted(next)
    localStorage.setItem('jarvis_voice_enabled', String(!next))
    if (next && typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel()
    }
  }

  function handleChip(chip: string) {
    router.push(`/jarvis?q=${encodeURIComponent(chip)}`)
  }

  const display = data ?? FALLBACK

  return (
    <div className="bg-hud-surface border border-hud-border rounded p-4">
      <div className="flex items-start justify-between mb-3">
        <div className="font-mono text-hud-muted text-[9px] tracking-widest">
          JARVIS // MORNING BRIEFING
        </div>
        <button
          onClick={toggleMute}
          className="font-mono text-[9px] tracking-widest text-hud-muted border border-hud-border rounded px-2 py-0.5 hover:text-hud-primary hover:border-hud-primary transition-colors"
        >
          {muted ? 'VOICE OFF' : 'MUTE'}
        </button>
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

'use client'

import { useState, useEffect } from 'react'

export function VoicePanel() {
  const [enabled, setEnabled] = useState(true)

  useEffect(() => {
    setEnabled(localStorage.getItem('jarvis_voice_enabled') !== 'false')
  }, [])

  function toggle() {
    const next = !enabled
    setEnabled(next)
    localStorage.setItem('jarvis_voice_enabled', String(next))
    if (!next && typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel()
    }
  }

  return (
    <div className="border border-hud-border rounded p-4 bg-hud-surface">
      <div className="font-mono text-hud-muted text-[9px] tracking-widest mb-3">
        AUDIO SYSTEMS // VOICE INTERFACE
      </div>
      <div className="flex items-center justify-between">
        <div>
          <div className="font-mono text-hud-text text-xs">Jarvis Voice Readout</div>
          <div className="font-mono text-hud-muted text-[9px]">Morning briefing speech</div>
        </div>
        <button
          onClick={toggle}
          className={`font-mono text-[9px] tracking-widest border rounded px-4 py-2 transition-colors ${
            enabled
              ? 'bg-hud-primary text-hud-bg border-hud-primary'
              : 'text-hud-muted border-hud-border hover:border-hud-primary hover:text-hud-primary'
          }`}
        >
          {enabled ? 'ONLINE' : 'OFFLINE'}
        </button>
      </div>
    </div>
  )
}

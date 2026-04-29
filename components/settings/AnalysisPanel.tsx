'use client'

import { useState, useEffect } from 'react'

interface AnalysisStatus {
  prevMonth: string
  hasReport: boolean
}

export function AnalysisPanel() {
  const [status, setStatus] = useState<AnalysisStatus | null>(null)
  const [running, setRunning] = useState(false)
  const [result, setResult] = useState<string | null>(null)

  useEffect(() => {
    fetch('/api/jarvis/analyze')
      .then(r => r.json())
      .then(setStatus)
      .catch(() => {})
  }, [])

  async function runAnalysis() {
    if (!status) return
    setRunning(true)
    setResult(null)
    try {
      const res = await fetch('/api/jarvis/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ month: status.prevMonth }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Analysis failed')
      setResult(`Analysis complete. ${data.memoriesWritten} observations saved.`)
      // Re-check status
      fetch('/api/jarvis/analyze').then(r => r.json()).then(setStatus).catch(() => {})
    } catch (err) {
      setResult(err instanceof Error ? err.message : 'Analysis failed, sir.')
    } finally {
      setRunning(false)
    }
  }

  return (
    <div className="border border-hud-border rounded p-4 bg-hud-surface">
      <div className="font-mono text-hud-muted text-[9px] tracking-widest mb-3">
        LEARNING ENGINE // MONTH-END ANALYSIS
      </div>
      {status ? (
        <div className="space-y-3">
          <div className="font-mono text-[9px] text-hud-muted">
            {status.prevMonth}: {status.hasReport ? (
              <span className="text-green-400">ANALYSIS COMPLETE</span>
            ) : (
              <span className="text-amber-400">PENDING ANALYSIS</span>
            )}
          </div>
          <button
            onClick={runAnalysis}
            disabled={running}
            className="font-mono text-[9px] tracking-widest text-hud-bg bg-hud-primary px-4 py-2 rounded disabled:opacity-40 hover:opacity-90 transition-opacity"
          >
            {running ? 'ANALYZING...' : 'RUN MONTH ANALYSIS'}
          </button>
          {result && (
            <div className="font-mono text-[9px] text-hud-text">{result}</div>
          )}
        </div>
      ) : (
        <div className="font-mono text-hud-muted text-[9px] animate-pulse">CHECKING STATUS...</div>
      )}
    </div>
  )
}

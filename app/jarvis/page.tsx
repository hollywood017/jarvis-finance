import { Suspense } from 'react'
import { ChatInterface } from '@/components/jarvis/ChatInterface'

export default function JarvisPage() {
  return (
    <div className="border border-hud-border rounded bg-hud-surface">
      <div className="px-5 pt-4 pb-2 border-b border-hud-border">
        <div className="font-mono text-hud-muted text-[9px] tracking-widest">
          JARVIS // DIRECT INTERFACE
        </div>
        <div className="font-mono text-hud-primary text-xs mt-0.5">
          CONVERSATIONAL AI — CLAUDE SONNET 4.6
        </div>
      </div>
      <Suspense fallback={null}>
        <ChatInterface />
      </Suspense>
    </div>
  )
}

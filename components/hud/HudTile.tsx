import React from 'react'

type HudTileProps =
  | { label: string; value: string; sub?: string; children?: never }
  | { label: string; children: React.ReactNode; value?: never; sub?: never }

export function HudTile({ label, value, sub, children }: HudTileProps) {
  return (
    <div className="border border-hud-border rounded bg-hud-surface p-4">
      <div className="font-mono text-hud-muted text-[9px] tracking-widest uppercase mb-1.5">
        {label}
      </div>
      {children ?? (
        <>
          <div
            className="font-mono text-hud-primary text-2xl font-bold"
            style={{ textShadow: '0 0 10px #00d4ff50' }}
          >
            {value}
          </div>
          {sub && (
            <div className="font-sans text-hud-muted text-[10px] mt-1">{sub}</div>
          )}
        </>
      )}
    </div>
  )
}

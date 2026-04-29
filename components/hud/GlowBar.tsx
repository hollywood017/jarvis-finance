interface GlowBarProps {
  value: number
  max: number
  height?: number
}

export function GlowBar({ value, max, height = 4 }: GlowBarProps) {
  const pct = max > 0 ? Math.min((value / max) * 100, 100) : 0
  const isOver = value > max
  const isWarning = !isOver && pct >= 80

  const color = isOver ? '#ef4444' : isWarning ? '#f59e0b' : '#00d4ff'
  const glow = isOver
    ? '0 0 4px #ef444480'
    : isWarning
    ? '0 0 4px #f59e0b80'
    : '0 0 4px #00d4ff60'

  return (
    <div className="bg-hud-surface rounded-sm" style={{ height }}>
      <div
        className="rounded-sm transition-all duration-500"
        style={{
          width: `${pct}%`,
          height: '100%',
          background: color,
          boxShadow: glow,
        }}
      />
    </div>
  )
}

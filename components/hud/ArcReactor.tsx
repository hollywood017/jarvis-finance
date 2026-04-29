interface ArcReactorProps {
  level: number
  xp: number
  xpToNext: number
  size?: number
}

export function ArcReactor({ level, xp, xpToNext, size = 52 }: ArcReactorProps) {
  const radius = size / 2 - 4
  const circumference = 2 * Math.PI * radius
  const progress = xpToNext > 0 ? Math.min(xp / xpToNext, 1) : 0
  const strokeDashoffset = circumference * (1 - progress)

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#00d4ff15"
          strokeWidth="3"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#00d4ff"
          strokeWidth="3"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          style={{ filter: 'drop-shadow(0 0 4px #00d4ff)' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-mono text-hud-primary text-[10px] font-bold leading-none">
          LVL
        </span>
        <span className="font-mono text-hud-primary text-sm font-bold leading-none">
          {level}
        </span>
      </div>
    </div>
  )
}

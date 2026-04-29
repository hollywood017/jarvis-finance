'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

const NAV_LINKS = [
  { href: '/', label: 'DASHBOARD' },
  { href: '/transactions', label: 'TRANSACTIONS' },
  { href: '/subscriptions', label: 'SUBSCRIPTIONS' },
  { href: '/goals', label: 'GOALS' },
  { href: '/budget', label: 'BUDGET' },
  { href: '/jarvis', label: 'JARVIS' },
  { href: '/settings', label: 'SETTINGS' },
]

export function HudNav() {
  const pathname = usePathname()

  return (
    <nav className="bg-black border-b border-hud-border px-6 py-3 flex items-center justify-between">
      <div className="flex items-center gap-3">
        <ArcReactorIcon />
        <div>
          <div className="font-mono text-hud-primary text-sm tracking-widest font-bold">
            J.A.R.V.I.S
          </div>
          <div className="font-mono text-hud-muted text-[9px] tracking-widest">
            FINANCIAL SYSTEMS ONLINE
          </div>
        </div>
      </div>

      <div className="flex gap-5">
        {NAV_LINKS.map(({ href, label }) => {
          const active = pathname === href
          return (
            <Link
              key={href}
              href={href}
              className={`font-mono text-xs tracking-wider transition-colors ${
                active
                  ? 'text-hud-primary border-b border-hud-primary pb-0.5'
                  : 'text-hud-muted hover:text-hud-primary'
              }`}
            >
              {label}
            </Link>
          )
        })}
      </div>

      <div className="border border-hud-border rounded-full px-3 py-1 flex items-center gap-2">
        <div
          className="w-1.5 h-1.5 rounded-full bg-hud-primary"
          style={{ boxShadow: '0 0 4px #00d4ff' }}
        />
        <span className="font-mono text-hud-primary text-[10px] tracking-widest">SYNCED</span>
      </div>
    </nav>
  )
}

function ArcReactorIcon() {
  return (
    <div className="relative w-7 h-7">
      <svg width="28" height="28" viewBox="0 0 28 28" className="-rotate-90">
        <circle cx="14" cy="14" r="11" fill="none" stroke="#00d4ff20" strokeWidth="2" />
        <circle
          cx="14"
          cy="14"
          r="11"
          fill="none"
          stroke="#00d4ff"
          strokeWidth="2"
          style={{ filter: 'drop-shadow(0 0 3px #00d4ff)' }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <div
          className="w-2 h-2 rounded-full bg-hud-primary"
          style={{ boxShadow: '0 0 6px #00d4ff' }}
        />
      </div>
    </div>
  )
}

'use client'

import { useEffect, useState } from 'react'
import { ArcReactor } from './ArcReactor'

interface XpSummary {
  totalXp: number
  level: number
  xpIntoLevel: number
  xpToNext: number
}

export function XpReactor() {
  const [xp, setXp] = useState<XpSummary>({ totalXp: 0, level: 1, xpIntoLevel: 0, xpToNext: 500 })

  useEffect(() => {
    fetch('/api/xp')
      .then(r => r.json())
      .then(setXp)
      .catch(() => {})
  }, [])

  return <ArcReactor level={xp.level} xp={xp.xpIntoLevel} xpToNext={xp.xpToNext} />
}

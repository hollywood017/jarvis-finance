import { NextResponse } from 'next/server'
import { toggleFlag, deleteSubscription } from '@/lib/subscriptions'
import { awardXp } from '@/lib/xp'
import { getDb } from '@/lib/db'

export function PATCH(_request: Request, { params }: { params: { id: string } }) {
  const db = getDb()
  const before = db.prepare('SELECT flagged FROM subscriptions WHERE id = ?').get(params.id) as { flagged: number } | undefined
  toggleFlag(params.id)
  const newFlagged = before ? (before.flagged === 1 ? 0 : 1) : 1
  if (newFlagged === 1) {
    awardXp('subscription_flagged', `Flagged subscription for cancellation`)
  }
  return new NextResponse(null, { status: 204 })
}

export function DELETE(_request: Request, { params }: { params: { id: string } }) {
  deleteSubscription(params.id)
  return new NextResponse(null, { status: 204 })
}

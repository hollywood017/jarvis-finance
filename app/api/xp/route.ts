import { NextResponse } from 'next/server'
import { getXpSummary, awardXp, XP_VALUES } from '@/lib/xp'

export function GET() {
  const summary = getXpSummary()
  return NextResponse.json(summary)
}

export async function POST(request: Request) {
  const { eventType, description } = await request.json()
  if (!eventType || !(eventType in XP_VALUES)) {
    return NextResponse.json({ error: 'invalid eventType' }, { status: 400 })
  }
  if (!description) {
    return NextResponse.json({ error: 'description required' }, { status: 400 })
  }
  const event = awardXp(eventType, description)
  return NextResponse.json(event, { status: 201 })
}

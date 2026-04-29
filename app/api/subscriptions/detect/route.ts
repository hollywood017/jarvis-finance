import { NextResponse } from 'next/server'
import { detectSubscriptions } from '@/lib/subscriptions'

export function POST() {
  const detected = detectSubscriptions()
  return NextResponse.json({ detected })
}

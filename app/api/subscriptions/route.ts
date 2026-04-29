import { NextResponse } from 'next/server'
import { getSubscriptions, createSubscription } from '@/lib/subscriptions'

export function GET() {
  return NextResponse.json(getSubscriptions())
}

export async function POST(request: Request) {
  const body = await request.json()
  const { merchant, amount, interval_days } = body
  if (!merchant || !amount) {
    return NextResponse.json({ error: 'Missing fields' }, { status: 400 })
  }
  const sub = createSubscription({
    merchant,
    amount: Number(amount),
    interval_days: Number(interval_days ?? 30),
  })
  return NextResponse.json(sub, { status: 201 })
}

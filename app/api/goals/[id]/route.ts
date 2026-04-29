import { NextResponse } from 'next/server'
import { contribute, completeGoal, deleteGoal } from '@/lib/goals'

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  const body = await request.json()
  const { action, amount } = body

  if (action === 'contribute') {
    if (!amount || Number(amount) <= 0) {
      return NextResponse.json({ error: 'amount must be positive' }, { status: 400 })
    }
    contribute(params.id, Number(amount))
    return NextResponse.json({ ok: true })
  }

  if (action === 'complete') {
    completeGoal(params.id)
    return NextResponse.json({ ok: true })
  }

  return NextResponse.json({ error: 'Unknown action' }, { status: 400 })
}

export function DELETE(
  _request: Request,
  { params }: { params: { id: string } }
) {
  deleteGoal(params.id)
  return NextResponse.json({ ok: true })
}

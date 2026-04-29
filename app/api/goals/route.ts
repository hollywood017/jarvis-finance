import { NextResponse } from 'next/server'
import { getGoals, createGoal } from '@/lib/goals'
import { awardXp } from '@/lib/xp'

export function GET() {
  return NextResponse.json(getGoals())
}

export async function POST(request: Request) {
  const body = await request.json()
  const { name, emoji, target_amount, term, category } = body
  if (!name || !target_amount || !term) {
    return NextResponse.json({ error: 'Missing fields' }, { status: 400 })
  }
  if (term !== 'short' && term !== 'long') {
    return NextResponse.json({ error: 'term must be short or long' }, { status: 400 })
  }
  const goal = createGoal({
    name,
    emoji: emoji ?? '🎯',
    target_amount: Number(target_amount),
    term,
    category: category ?? 'General',
  })
  awardXp('goal_created', `Created goal: ${name}`)
  return NextResponse.json(goal, { status: 201 })
}

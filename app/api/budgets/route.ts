import { NextResponse } from 'next/server'
import { getBudgetsWithSpend, createBudget } from '@/lib/budget'
import { awardXp } from '@/lib/xp'

export function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const month = searchParams.get('month') ?? new Date().toISOString().slice(0, 7)
  const budgets = getBudgetsWithSpend(month)
  return NextResponse.json(budgets)
}

export async function POST(request: Request) {
  const body = await request.json()
  const { category, monthly_limit, month, nws } = body
  if (!category || !monthly_limit || !month) {
    return NextResponse.json({ error: 'Missing fields' }, { status: 400 })
  }
  const budget = createBudget({ category, monthly_limit: Number(monthly_limit), month, nws: nws ?? null })
  awardXp('budget_created', `Created budget for ${category}`)
  return NextResponse.json(budget, { status: 201 })
}

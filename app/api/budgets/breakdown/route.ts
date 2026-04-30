import { NextResponse } from 'next/server'
import { getNWSBreakdown } from '@/lib/budget'
import { getDb } from '@/lib/db'

export function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const month = searchParams.get('month') ?? new Date().toISOString().slice(0, 7)

  // Plaid sign: negative = inflow. Get last 90-day monthly average income.
  const db = getDb()
  const today = new Date()
  const start = new Date(today.getTime() - 90 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
  const end   = today.toISOString().slice(0, 10)

  const incomeRow = db.prepare(`
    SELECT COALESCE(SUM(-amount), 0) AS total
    FROM transactions
    WHERE date BETWEEN ? AND ? AND amount < 0
  `).get(start, end) as { total: number }

  const monthly_income = incomeRow.total / 3
  const breakdown = getNWSBreakdown(month, monthly_income)
  return NextResponse.json(breakdown)
}

import { NextResponse } from 'next/server'
import { proposeBudget } from '@/lib/budget-proposal'
import { getDb } from '@/lib/db'
import { getGoals, createGoal } from '@/lib/goals'
import { awardXp } from '@/lib/xp'
import { randomUUID } from 'crypto'

const CURRENT_MONTH = () => new Date().toISOString().slice(0, 7)

export async function GET() {
  return NextResponse.json(proposeBudget())
}

export async function POST() {
  const proposal = proposeBudget()
  const db = getDb()
  const month = CURRENT_MONTH()

  const insert = db.prepare(`
    INSERT INTO budgets (id, category, monthly_limit, month, nws) VALUES (?, ?, ?, ?, ?)
  `)
  const exists = db.prepare(
    `SELECT id FROM budgets WHERE category = ? AND month = ?`
  )

  const tx = db.transaction(() => {
    for (const b of proposal.budgets) {
      if (exists.get(b.category, month)) continue
      insert.run(randomUUID(), b.category, b.monthly_limit, month, b.nws)
    }
  })
  tx()

  // Seed short-term safety-buffer goal if none exist
  let seededGoal = false
  try {
    const existingGoals = getGoals()
    if (existingGoals.length === 0 && proposal.surplus > 0) {
      createGoal({
        name: '3-Month Safety Buffer',
        emoji: '🛡️',
        target_amount: Math.round(proposal.surplus * 3),
        term: 'short',
        category: 'Savings',
      })
      seededGoal = true
    }
  } catch {
    // non-fatal
  }

  try {
    awardXp('budget_created', 'Auto-budget generated from spending history')
  } catch {
    // non-fatal
  }

  return NextResponse.json({ committed: proposal.budgets.length, seededGoal, proposal })
}

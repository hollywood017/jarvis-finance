import Anthropic from '@anthropic-ai/sdk'
import { NextResponse } from 'next/server'
import { getFinancialContext, buildSystemPrompt, saveMemory, saveMonthlyReport, getMonthlyReport } from '@/lib/jarvis'
import { awardXp } from '@/lib/xp'
import { getDb } from '@/lib/db'

const client = new Anthropic()

export function GET() {
  const now = new Date()
  const prevMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1)
  const prevMonth = prevMonthDate.toISOString().slice(0, 7)
  const report = getMonthlyReport(prevMonth)
  return NextResponse.json({ prevMonth, hasReport: !!report })
}

export async function POST(request: Request) {
  const body = await request.json()
  const { month } = body

  if (!month || !/^\d{4}-\d{2}$/.test(month)) {
    return NextResponse.json({ error: 'month must be YYYY-MM' }, { status: 400 })
  }

  const db = getDb()

  // Compute actuals — Plaid convention: positive=outflow(spend), negative=inflow(income)
  const incomeRow = db.prepare(
    `SELECT COALESCE(SUM(-amount), 0) AS total FROM transactions WHERE date LIKE ? || '-%' AND amount < 0`
  ).get(month) as { total: number }

  const spendRow = db.prepare(
    `SELECT COALESCE(SUM(amount), 0) AS total FROM transactions WHERE date LIKE ? || '-%' AND amount > 0`
  ).get(month) as { total: number }

  const incomeVal = incomeRow.total
  const spendVal = spendRow.total
  const savedVal = incomeVal - spendVal

  // Build analysis prompt
  const ctx = getFinancialContext(month)
  const system = buildSystemPrompt(ctx)

  const analysisPrompt = `Analyze the month of ${month}.
Income: $${incomeVal.toFixed(2)}, Total spend: $${spendVal.toFixed(2)}, Saved: $${savedVal.toFixed(2)}.

Produce a structured analysis with:
1. A brief summary (2-3 sentences)
2. 3-5 key observations as a JSON array on a line starting with OBSERVATIONS: followed by the array, e.g. OBSERVATIONS: [{"type":"observation","content":"..."},...]
   Valid types: observation, habit, warning, achievement
3. One actionable recommendation for next month

Be direct. No preamble.`

  try {
    const response = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 1024,
      system,
      messages: [{ role: 'user', content: analysisPrompt }],
    })

    const text = response.content[0].type === 'text' ? response.content[0].text : ''

    // Parse observations
    const obsMatch = text.match(/OBSERVATIONS:\s*(\[[\s\S]*?\])/m)
    let observations: Array<{ type: string; content: string }> = []
    if (obsMatch) {
      try { observations = JSON.parse(obsMatch[1]) } catch { /* ignore parse failure */ }
    }

    // Save memories
    for (const obs of observations) {
      saveMemory({ type: obs.type || 'observation', content: obs.content, month })
    }

    // Upsert monthly report
    const insights = text.replace(/OBSERVATIONS:[\s\S]*?\]/m, '').trim()
    const report = saveMonthlyReport({
      month,
      income: incomeVal,
      total_spend: spendVal,
      saved: savedVal,
      insights_json: JSON.stringify(insights),
    })

    // Award XP
    awardXp('month_analyzed', `Month-end analysis: ${month}`)

    return NextResponse.json({ report, memoriesWritten: observations.length })
  } catch (error) {
    console.error('Month analysis error:', error)
    return NextResponse.json({ error: 'Analysis failed. Try again, sir.' }, { status: 502 })
  }
}

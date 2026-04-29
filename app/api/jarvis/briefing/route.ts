import Anthropic from '@anthropic-ai/sdk'
import { NextResponse } from 'next/server'
import { getFinancialContext, buildSystemPrompt } from '@/lib/jarvis'

const client = new Anthropic()

const FALLBACK = {
  briefing: 'Financial systems initializing. Standing by, sir.',
  chips: ['Review budgets', 'Check goals', 'View subscriptions'],
}

export async function GET() {
  try {
    const currentMonth = new Date().toISOString().slice(0, 7)
    const ctx = getFinancialContext(currentMonth)
    const system = buildSystemPrompt(ctx)

    const response = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 512,
      system,
      messages: [{
        role: 'user',
        content: "Give me this morning's financial briefing. Be concise — 3-4 sentences max. After the briefing text, output exactly 3 suggestion chips on the last line as: CHIPS: [\"...\", \"...\", \"...\"]",
      }],
    })

    const text = response.content[0].type === 'text' ? response.content[0].text : ''

    const chipsMatch = text.match(/CHIPS:\s*(\[[\s\S]*?\])\s*$/)
    let chips: string[] = FALLBACK.chips
    let briefing = text

    if (chipsMatch) {
      try {
        chips = JSON.parse(chipsMatch[1])
        briefing = text.slice(0, text.lastIndexOf('CHIPS:')).trim()
      } catch {
        // keep fallback chips
      }
    }

    return NextResponse.json({ briefing, chips })
  } catch {
    return NextResponse.json(FALLBACK)
  }
}

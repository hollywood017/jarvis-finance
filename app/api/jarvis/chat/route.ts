import Anthropic from '@anthropic-ai/sdk'
import { NextResponse } from 'next/server'
import { getFinancialContext, buildSystemPrompt } from '@/lib/jarvis'

const client = new Anthropic()

export async function POST(request: Request) {
  const body = await request.json()
  const { messages } = body

  if (!messages || !Array.isArray(messages)) {
    return NextResponse.json({ error: 'messages array required' }, { status: 400 })
  }

  const currentMonth = new Date().toISOString().slice(0, 7)
  const ctx = getFinancialContext(currentMonth)
  const system = buildSystemPrompt(ctx)

  try {
    const response = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 1024,
      system,
      messages: messages as Anthropic.MessageParam[],
    })
    const reply = response.content[0].type === 'text' ? response.content[0].text : ''
    return NextResponse.json({ reply })
  } catch (error) {
    console.error('Jarvis chat error:', error)
    return NextResponse.json(
      { error: 'Jarvis systems offline. Try again, sir.' },
      { status: 502 }
    )
  }
}

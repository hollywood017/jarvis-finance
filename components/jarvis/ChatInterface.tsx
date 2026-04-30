'use client'

import { useState, useRef, useEffect } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'

interface Message {
  role: 'user' | 'assistant'
  content: string
}

const INITIAL_MESSAGES: Message[] = [
  {
    role: 'assistant',
    content: 'Good morning, sir. Financial systems are online. What would you like to review today?',
  },
]

export function ChatInterface() {
  const [messages, setMessages] = useState<Message[]>(INITIAL_MESSAGES)
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const bottomRef = useRef<HTMLDivElement>(null)
  const searchParams = useSearchParams()
  const router = useRouter()

  // Auto-scroll on new messages
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages.length])

  // Auto-send chip query from URL
  useEffect(() => {
    const q = searchParams.get('q')
    if (q) {
      router.replace('/jarvis')  // clean URL
      handleSend(q)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function handleSend(content?: string) {
    const text = (content ?? input).trim()
    if (!text || loading) return

    const userMessage: Message = { role: 'user', content: text }
    const nextMessages = [...messages, userMessage]
    setMessages(nextMessages)
    setInput('')
    setLoading(true)
    setError(null)

    try {
      const res = await fetch('/api/jarvis/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: nextMessages }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Request failed')
      setMessages(prev => [...prev, { role: 'assistant', content: data.reply }])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Jarvis systems offline, sir.')
    } finally {
      setLoading(false)
    }

    // Fire-and-forget XP award
    fetch('/api/xp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ eventType: 'jarvis_chat', description: 'Jarvis consultation' }),
    }).catch(err => console.error('XP award failed:', err))
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  return (
    <div className="flex flex-col h-[600px]">
      {/* Message feed */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.map((msg, i) => (
          <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            {msg.role === 'assistant' && (
              <div className="font-mono text-hud-muted text-[9px] tracking-widest mr-2 mt-1 shrink-0">
                JARVIS //
              </div>
            )}
            <div
              className={
                msg.role === 'user'
                  ? 'bg-hud-primary text-hud-bg font-mono text-xs rounded px-3 py-2 max-w-[70%]'
                  : 'font-sans text-sm text-hud-text border border-hud-border rounded px-3 py-2 max-w-[80%] bg-hud-surface'
              }
            >
              {msg.content}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex justify-start">
            <div className="font-mono text-hud-muted text-[9px] tracking-widest mr-2 mt-1">JARVIS //</div>
            <div className="font-mono text-hud-muted text-xs animate-pulse">PROCESSING...</div>
          </div>
        )}

        {error && (
          <div className="font-mono text-red-400 text-xs text-center py-2">{error}</div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input bar */}
      <div className="border-t border-hud-border p-3 flex gap-2">
        <textarea
          className="flex-1 bg-hud-surface border border-hud-border rounded px-3 py-2 font-sans text-sm text-hud-text placeholder:text-hud-muted resize-none focus:outline-none focus:border-hud-primary"
          placeholder="Query Jarvis..."
          rows={1}
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={loading}
        />
        <button
          className="font-mono text-[9px] tracking-widest text-hud-bg bg-hud-primary px-4 py-2 rounded disabled:opacity-40 hover:opacity-90 transition-opacity"
          onClick={() => handleSend()}
          disabled={loading || !input.trim()}
        >
          SEND
        </button>
      </div>
    </div>
  )
}

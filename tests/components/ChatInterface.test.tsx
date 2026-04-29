import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { ChatInterface } from '@/components/jarvis/ChatInterface'

// Mock Next.js router and searchParams
vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({ replace: vi.fn() }),
}))

// Mock fetch
beforeEach(() => {
  global.fetch = vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ reply: 'Test reply from Jarvis.' }),
  })
})

describe('ChatInterface', () => {
  it('renders the initial greeting', () => {
    render(<ChatInterface />)
    expect(screen.getByText(/Financial systems are online/i)).toBeTruthy()
  })

  it('shows input textarea and send button', () => {
    render(<ChatInterface />)
    expect(screen.getByPlaceholderText('Query Jarvis...')).toBeTruthy()
    expect(screen.getByText('SEND')).toBeTruthy()
  })

  it('sends a message and shows the reply', async () => {
    render(<ChatInterface />)
    const textarea = screen.getByPlaceholderText('Query Jarvis...')
    fireEvent.change(textarea, { target: { value: 'How are my finances?' } })
    fireEvent.click(screen.getByText('SEND'))
    await waitFor(() => screen.getByText('Test reply from Jarvis.'))
    expect(screen.getByText('Test reply from Jarvis.')).toBeTruthy()
  })

  it('disables send button while loading', async () => {
    // Never resolve
    global.fetch = vi.fn().mockReturnValue(new Promise(() => {}))
    render(<ChatInterface />)
    const textarea = screen.getByPlaceholderText('Query Jarvis...')
    fireEvent.change(textarea, { target: { value: 'Test' } })
    fireEvent.click(screen.getByText('SEND'))
    await waitFor(() => {
      const btn = screen.getByText('SEND')
      expect(btn).toHaveAttribute('disabled')
    })
  })
})

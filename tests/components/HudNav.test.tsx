import { render, screen } from '@testing-library/react'
import { HudNav } from '@/components/nav/HudNav'

vi.mock('next/navigation', () => ({
  usePathname: () => '/',
}))

describe('HudNav', () => {
  it('renders all 6 navigation links', () => {
    render(<HudNav />)
    expect(screen.getByText('DASHBOARD')).toBeInTheDocument()
    expect(screen.getByText('TRANSACTIONS')).toBeInTheDocument()
    expect(screen.getByText('SUBSCRIPTIONS')).toBeInTheDocument()
    expect(screen.getByText('GOALS')).toBeInTheDocument()
    expect(screen.getByText('BUDGET')).toBeInTheDocument()
    expect(screen.getByText('JARVIS')).toBeInTheDocument()
  })

  it('renders J.A.R.V.I.S brand text', () => {
    render(<HudNav />)
    expect(screen.getByText('J.A.R.V.I.S')).toBeInTheDocument()
  })

  it('renders system status text', () => {
    render(<HudNav />)
    expect(screen.getByText('FINANCIAL SYSTEMS ONLINE')).toBeInTheDocument()
  })

  it('renders sync status indicator', () => {
    render(<HudNav />)
    expect(screen.getByText('SYNCED')).toBeInTheDocument()
  })

  it('applies active styles to current route link', () => {
    render(<HudNav />)
    const dashboardLink = screen.getByText('DASHBOARD')
    expect(dashboardLink.className).toContain('text-hud-primary')
  })
})

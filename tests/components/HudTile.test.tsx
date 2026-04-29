import { render, screen } from '@testing-library/react'
import { HudTile } from '@/components/hud/HudTile'

describe('HudTile', () => {
  it('renders label text', () => {
    render(<HudTile label="NET WORTH" value="$24,830" />)
    expect(screen.getByText('NET WORTH')).toBeInTheDocument()
  })

  it('renders value text', () => {
    render(<HudTile label="SAVED" value="$850" />)
    expect(screen.getByText('$850')).toBeInTheDocument()
  })

  it('renders sub text when provided', () => {
    render(<HudTile label="SAVED" value="$850" sub="Best month yet" />)
    expect(screen.getByText('Best month yet')).toBeInTheDocument()
  })

  it('does not render sub text when omitted', () => {
    render(<HudTile label="SAVED" value="$850" />)
    expect(screen.queryByText('Best month yet')).not.toBeInTheDocument()
  })

  it('renders children instead of value when provided', () => {
    render(
      <HudTile label="XP">
        <span>custom content</span>
      </HudTile>
    )
    expect(screen.getByText('custom content')).toBeInTheDocument()
  })

  it('suppresses value when children are provided', () => {
    render(
      <HudTile label="XP">
        <span>custom content</span>
      </HudTile>
    )
    expect(screen.getByText('custom content')).toBeInTheDocument()
  })
})

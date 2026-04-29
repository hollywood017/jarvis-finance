import { render, screen } from '@testing-library/react'
import { ArcReactor } from '@/components/hud/ArcReactor'

describe('ArcReactor', () => {
  it('displays the level number', () => {
    render(<ArcReactor level={4} xp={680} xpToNext={1000} />)
    expect(screen.getByText('4')).toBeInTheDocument()
  })

  it('displays LVL label', () => {
    render(<ArcReactor level={1} xp={0} xpToNext={500} />)
    expect(screen.getByText('LVL')).toBeInTheDocument()
  })

  it('sets stroke-dashoffset based on xp progress', () => {
    const { container } = render(
      <ArcReactor level={1} xp={250} xpToNext={500} size={52} />
    )
    const circles = container.querySelectorAll('circle')
    const progressCircle = circles[1]
    const radius = 22 // (52/2) - 4
    const circumference = 2 * Math.PI * radius
    const expected = circumference * (1 - 0.5) // strokeDashoffset at 50% progress
    expect(
      parseFloat(progressCircle.getAttribute('stroke-dashoffset')!)
    ).toBeCloseTo(expected, 1)
  })

  it('sets dashoffset to 0 when xp equals xpToNext (full ring)', () => {
    const { container } = render(
      <ArcReactor level={1} xp={500} xpToNext={500} size={52} />
    )
    const circles = container.querySelectorAll('circle')
    const progressCircle = circles[1]
    expect(
      parseFloat(progressCircle.getAttribute('stroke-dashoffset')!)
    ).toBeCloseTo(0, 1)
  })
})

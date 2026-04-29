import { render } from '@testing-library/react'
import { GlowBar } from '@/components/hud/GlowBar'

function getInnerBar(container: HTMLElement): HTMLElement {
  return container.querySelector('div > div > div') as HTMLElement
}

describe('GlowBar', () => {
  it('renders at correct percentage width', () => {
    const { container } = render(<GlowBar value={50} max={100} />)
    expect(getInnerBar(container).style.width).toBe('50%')
  })

  it('caps width at 100% when over budget', () => {
    const { container } = render(<GlowBar value={150} max={100} />)
    expect(getInnerBar(container).style.width).toBe('100%')
  })

  it('uses cyan (#00d4ff) when under 80%', () => {
    const { container } = render(<GlowBar value={79} max={100} />)
    expect(getInnerBar(container).style.background).toBe('rgb(0, 212, 255)')
  })

  it('uses amber (#f59e0b) when between 80% and 100%', () => {
    const { container } = render(<GlowBar value={85} max={100} />)
    expect(getInnerBar(container).style.background).toBe('rgb(245, 158, 11)')
  })

  it('uses danger (#ef4444) when over 100%', () => {
    const { container } = render(<GlowBar value={110} max={100} />)
    expect(getInnerBar(container).style.background).toBe('rgb(239, 68, 68)')
  })

  it('respects custom height prop', () => {
    const { container } = render(<GlowBar value={50} max={100} height={8} />)
    const outer = container.querySelector('div') as HTMLElement
    expect(outer.style.height).toBe('8px')
  })

  it('renders zero-width bar when max is 0', () => {
    const { container } = render(<GlowBar value={0} max={0} />)
    expect(getInnerBar(container).style.width).toBe('0%')
  })
})

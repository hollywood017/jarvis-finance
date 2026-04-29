'use client'
import { usePlaidLink } from 'react-plaid-link'
import { useEffect, useState } from 'react'

interface Props {
  onSuccess: () => void
}

export function PlaidLinkButton({ onSuccess }: Props) {
  const [linkToken, setLinkToken] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    fetch('/api/plaid/link')
      .then(r => r.json())
      .then(d => setLinkToken(d.link_token))
      .catch(() => {})
  }, [])

  const { open, ready } = usePlaidLink({
    token: linkToken ?? '',
    onSuccess: async (public_token, metadata) => {
      setLoading(true)
      await fetch('/api/plaid/exchange', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ public_token, institution_name: metadata.institution?.name }),
      })
      setLoading(false)
      onSuccess()
    },
  })

  return (
    <button
      onClick={() => open()}
      disabled={!ready || !linkToken || loading}
      className="font-mono text-[9px] tracking-widest text-hud-bg bg-hud-primary px-6 py-3 rounded disabled:opacity-40 hover:opacity-90 transition-opacity"
    >
      {loading ? 'LINKING...' : 'LINK BANK ACCOUNT'}
    </button>
  )
}

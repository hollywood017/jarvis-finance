'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { PlaidLinkButton } from '@/components/plaid/PlaidLinkButton'

type Step = 'welcome' | 'connect' | 'income' | 'done'

export function OnboardingFlow() {
  const [step, setStep] = useState<Step>('welcome')
  const [income, setIncome] = useState('')
  const [saving, setSaving] = useState(false)
  const router = useRouter()

  async function saveIncomeAndFinish() {
    setSaving(true)
    // Save monthly income to settings
    if (income) {
      await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: 'monthly_income', value: income }),
      })
    }
    // Mark onboarding complete
    await fetch('/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: 'onboarding_complete', value: 'true' }),
    })
    // Award XP for completing onboarding
    await fetch('/api/xp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ eventType: 'plaid_connected', description: 'Onboarding complete — financial systems online' }),
    })
    setSaving(false)
    router.push('/')
  }

  return (
    <div className="min-h-screen bg-hud-bg flex items-center justify-center p-6">
      <div className="border border-hud-border rounded-lg p-10 bg-hud-surface max-w-lg w-full text-center space-y-6"
           style={{ boxShadow: '0 0 60px #00d4ff08' }}>

        {step === 'welcome' && (
          <>
            <div className="font-mono text-hud-muted text-[9px] tracking-widest">JARVIS // INITIALIZATION</div>
            <div className="font-mono text-hud-primary text-3xl" style={{ textShadow: '0 0 20px #00d4ff' }}>
              J.A.R.V.I.S.
            </div>
            <p className="font-sans text-hud-text text-base leading-relaxed">
              Good evening, sir. Let&apos;s get your financial systems online.
            </p>
            <button
              onClick={() => setStep('connect')}
              className="font-mono text-[9px] tracking-widest text-hud-bg bg-hud-primary px-8 py-3 rounded hover:opacity-90 transition-opacity"
            >
              INITIALIZE SYSTEMS
            </button>
          </>
        )}

        {step === 'connect' && (
          <>
            <div className="font-mono text-hud-muted text-[9px] tracking-widest">STEP 1 // LINK ACCOUNTS</div>
            <p className="font-sans text-hud-text text-sm leading-relaxed">
              Connect your bank accounts and credit cards. Jarvis will sync your transactions automatically.
            </p>
            <div className="flex flex-col items-center gap-3">
              <PlaidLinkButton onSuccess={() => setStep('income')} />
              <button
                onClick={() => setStep('income')}
                className="font-mono text-[9px] tracking-widest text-hud-muted hover:text-hud-text transition-colors"
              >
                SKIP FOR NOW
              </button>
            </div>
          </>
        )}

        {step === 'income' && (
          <>
            <div className="font-mono text-hud-muted text-[9px] tracking-widest">STEP 2 // MONTHLY INCOME</div>
            <p className="font-sans text-hud-text text-sm leading-relaxed">
              What is your approximate monthly take-home income?
            </p>
            <div className="flex flex-col items-center gap-3">
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 font-mono text-hud-primary text-sm">$</span>
                <input
                  type="number"
                  value={income}
                  onChange={e => setIncome(e.target.value)}
                  placeholder="5000"
                  className="bg-hud-bg border border-hud-border rounded pl-7 pr-4 py-2 font-mono text-sm text-hud-text placeholder:text-hud-muted focus:outline-none focus:border-hud-primary w-48 text-center"
                />
              </div>
              <button
                onClick={() => setStep('done')}
                className="font-mono text-[9px] tracking-widest text-hud-bg bg-hud-primary px-8 py-3 rounded hover:opacity-90 transition-opacity"
              >
                CONFIRM
              </button>
              <button
                onClick={() => setStep('done')}
                className="font-mono text-[9px] tracking-widest text-hud-muted hover:text-hud-text transition-colors"
              >
                SKIP
              </button>
            </div>
          </>
        )}

        {step === 'done' && (
          <>
            <div className="font-mono text-hud-muted text-[9px] tracking-widest">SYSTEMS // ONLINE</div>
            <div className="font-mono text-hud-primary text-2xl" style={{ textShadow: '0 0 20px #00d4ff' }}>
              FINANCIAL SYSTEMS ONLINE
            </div>
            <p className="font-sans text-hud-text text-sm leading-relaxed">
              All systems are go, sir. Your financial co-pilot is ready.
            </p>
            <button
              onClick={saveIncomeAndFinish}
              disabled={saving}
              className="font-mono text-[9px] tracking-widest text-hud-bg bg-hud-primary px-8 py-3 rounded disabled:opacity-40 hover:opacity-90 transition-opacity"
            >
              {saving ? 'INITIALIZING...' : 'ENTER DASHBOARD'}
            </button>
          </>
        )}

        {/* Step indicator */}
        <div className="flex justify-center gap-2 pt-2">
          {(['welcome', 'connect', 'income', 'done'] as Step[]).map((s) => (
            <div
              key={s}
              className={`w-1.5 h-1.5 rounded-full transition-colors ${step === s ? 'bg-hud-primary' : 'bg-hud-border'}`}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

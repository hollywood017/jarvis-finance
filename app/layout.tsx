import type { Metadata } from 'next'
import { HudNav } from '@/components/nav/HudNav'
import './globals.css'

export const metadata: Metadata = {
  title: 'J.A.R.V.I.S — Financial Systems',
  description: 'Personal finance co-pilot',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-black min-h-screen text-hud-text antialiased">
        <HudNav />
        <main className="px-6 py-5">{children}</main>
      </body>
    </html>
  )
}

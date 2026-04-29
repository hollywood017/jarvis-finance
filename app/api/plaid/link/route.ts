import { NextResponse } from 'next/server'
import { plaidClient } from '@/lib/plaid'
import { CountryCode, Products } from 'plaid'

export async function GET() {
  try {
    const response = await plaidClient.linkTokenCreate({
      user: { client_user_id: 'jarvis-user' },
      client_name: 'Jarvis Finance',
      products: [Products.Transactions],
      country_codes: [CountryCode.Us],
      language: 'en',
    })
    return NextResponse.json({ link_token: response.data.link_token })
  } catch (error) {
    console.error('Plaid link token error:', error)
    return NextResponse.json({ error: 'Failed to create link token' }, { status: 502 })
  }
}

import { NextResponse } from 'next/server'
import { detectSubscriptions, getAccountIdsByInstitution } from '@/lib/subscriptions'

/**
 * POST /api/subscriptions/scan
 * Body (optional): { institution?: string }
 *   institution: keyword to filter by (e.g. "capital one") — omit to scan all accounts
 *
 * Runs detectSubscriptions against ALL stored transactions (no date cap).
 * Also accepts bi-monthly, quarterly, and annual recurring patterns (not just monthly/weekly).
 */
export async function POST(request: Request) {
  let institution: string | undefined
  try {
    const body = await request.json()
    institution = body?.institution
  } catch {
    // body optional
  }

  let accountIds: string[] | undefined
  if (institution) {
    accountIds = getAccountIdsByInstitution(institution)
    if (accountIds.length === 0) {
      return NextResponse.json(
        { error: `No accounts found matching "${institution}"` },
        { status: 404 }
      )
    }
  }

  const detected = detectSubscriptions({ accountIds })
  return NextResponse.json({ detected, institution: institution ?? 'all accounts' })
}

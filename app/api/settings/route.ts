import { NextResponse } from 'next/server'
import { getDb } from '@/lib/db'

export function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const key = searchParams.get('key')
  const db = getDb()
  if (key) {
    const row = db.prepare('SELECT value FROM settings WHERE key=?').get(key) as { value: string } | undefined
    return NextResponse.json({ value: row?.value ?? null })
  }
  const all = db.prepare('SELECT * FROM settings').all()
  return NextResponse.json(all)
}

export async function POST(request: Request) {
  const { key, value } = await request.json()
  if (!key || value === undefined) {
    return NextResponse.json({ error: 'key and value required' }, { status: 400 })
  }
  const db = getDb()
  db.prepare(`INSERT INTO settings (key, value) VALUES (?, ?)
    ON CONFLICT(key) DO UPDATE SET value=excluded.value`
  ).run(key, String(value))
  return NextResponse.json({ key, value })
}

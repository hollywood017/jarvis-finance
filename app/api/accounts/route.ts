import { NextResponse } from 'next/server'
import { getDb } from '@/lib/db'
import { randomUUID } from 'crypto'

export function GET() {
  const db = getDb()
  const accounts = db.prepare('SELECT * FROM accounts ORDER BY name').all()
  return NextResponse.json(accounts)
}

export async function POST(request: Request) {
  const { name, type, balance } = await request.json()
  if (!name || !type) {
    return NextResponse.json({ error: 'name and type required' }, { status: 400 })
  }
  const db = getDb()
  const id = randomUUID()
  db.prepare(
    'INSERT INTO accounts (id, name, type, balance) VALUES (?, ?, ?, ?)'
  ).run(id, name, type, balance ?? 0)
  const account = db.prepare('SELECT * FROM accounts WHERE id = ?').get(id)
  return NextResponse.json(account, { status: 201 })
}

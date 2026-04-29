import { NextResponse } from 'next/server'
import { getDb } from '@/lib/db'

export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  const { category } = await request.json()
  if (!category) return NextResponse.json({ error: 'category required' }, { status: 400 })
  const db = getDb()
  db.prepare('UPDATE transactions SET category=? WHERE id=?').run(category, params.id)
  const tx = db.prepare('SELECT * FROM transactions WHERE id=?').get(params.id)
  return NextResponse.json(tx)
}

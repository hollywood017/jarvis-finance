import { NextResponse } from 'next/server'
import { getDb } from '@/lib/db'

export function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const month = searchParams.get('month')
  const category = searchParams.get('category')
  const search = searchParams.get('search')

  const db = getDb()
  let query = 'SELECT * FROM transactions WHERE 1=1'
  const params: (string | number)[] = []

  if (month) {
    query += ` AND date LIKE ?`
    params.push(`${month}-%`)
  }
  if (category && category !== 'all') {
    query += ` AND category = ?`
    params.push(category)
  }
  if (search) {
    query += ` AND merchant LIKE ?`
    params.push(`%${search}%`)
  }
  query += ' ORDER BY date DESC LIMIT 500'

  const transactions = db.prepare(query).all(...params)
  return NextResponse.json(transactions)
}

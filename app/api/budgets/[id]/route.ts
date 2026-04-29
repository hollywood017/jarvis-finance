import { NextResponse } from 'next/server'
import { deleteBudget } from '@/lib/budget'

export function DELETE(_request: Request, { params }: { params: { id: string } }) {
  deleteBudget(params.id)
  return new NextResponse(null, { status: 204 })
}

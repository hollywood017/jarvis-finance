import { NextResponse } from 'next/server'
import { toggleFlag, deleteSubscription } from '@/lib/subscriptions'

export function PATCH(_request: Request, { params }: { params: { id: string } }) {
  toggleFlag(params.id)
  return new NextResponse(null, { status: 204 })
}

export function DELETE(_request: Request, { params }: { params: { id: string } }) {
  deleteSubscription(params.id)
  return new NextResponse(null, { status: 204 })
}

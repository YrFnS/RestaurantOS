import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// Non-blocking broadcast to KDS socket service
function broadcastToKDS(event: string, data: unknown) {
  fetch('http://localhost:3003/broadcast', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ event, data }),
  }).catch(() => {
    // Swallow errors - socket service may not be running
  })
}

// Determine the appropriate socket event based on the action/status
function getItemEvent(body: Record<string, unknown>): string {
  const action = body.action as string | undefined;
  const status = body.status as string | undefined;
  
  if (action === 'bump' || status === 'ready' || status === 'served') return 'item:bumped';
  if (action === 'fire' || status === 'fired') return 'item:fired';
  if (action === 'recall') return 'item:recalled';
  // Default to bumped for any other status change
  return 'item:bumped';
}

// PUT /api/orders/items/[id] - Update order item status (fire, bump, hold)
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()

    const updateData: Record<string, unknown> = {}
    if (body.status !== undefined) updateData.status = body.status
    if (body.hold !== undefined) updateData.hold = body.hold
    if (body.quantity !== undefined) updateData.quantity = body.quantity
    if (body.notes !== undefined) updateData.notes = body.notes
    if (body.modifiers !== undefined) updateData.modifiers = body.modifiers
    if (body.seatNumber !== undefined) updateData.seatNumber = body.seatNumber
    if (body.station !== undefined) updateData.station = body.station

    // Set timestamps based on status
    if (body.status === 'fired') updateData.firedAt = new Date()
    if (body.status === 'ready' || body.status === 'served') updateData.readyAt = new Date()

    const orderItem = await db.orderItem.update({
      where: { id },
      data: updateData,
      include: { menuItem: true },
    })

    // Broadcast item update to KDS socket service (non-blocking)
    const event = getItemEvent(body);
    broadcastToKDS(event, orderItem)

    return NextResponse.json(orderItem)
  } catch (error) {
    console.error('Error updating order item:', error)
    return NextResponse.json({ error: 'Failed to update order item' }, { status: 500 })
  }
}

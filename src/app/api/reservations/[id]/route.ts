import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// PUT /api/reservations/[id] - Update reservation status
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()

    const updateData: Record<string, unknown> = {}
    if (body.status !== undefined) updateData.status = body.status
    if (body.customerName !== undefined) updateData.customerName = body.customerName
    if (body.customerPhone !== undefined) updateData.customerPhone = body.customerPhone
    if (body.customerEmail !== undefined) updateData.customerEmail = body.customerEmail
    if (body.partySize !== undefined) updateData.partySize = body.partySize
    if (body.tableId !== undefined) updateData.tableId = body.tableId || null
    if (body.dateTime !== undefined) updateData.dateTime = new Date(body.dateTime)
    if (body.notes !== undefined) updateData.notes = body.notes
    if (body.customerId !== undefined) updateData.customerId = body.customerId || null

    const reservation = await db.reservation.update({
      where: { id },
      data: updateData,
      include: {
        table: true,
        customer: true,
      },
    })

    // Update table status based on reservation status
    if (reservation.tableId) {
      let tableStatus = 'open'
      if (body.status === 'seated') tableStatus = 'occupied'
      else if (body.status === 'confirmed') tableStatus = 'reserved'
      else if (body.status === 'completed' || body.status === 'cancelled' || body.status === 'no_show') {
        // Check if there are other active reservations for this table
        const otherReservations = await db.reservation.count({
          where: {
            tableId: reservation.tableId,
            status: { in: ['confirmed'] },
            id: { not: id },
          },
        })
        tableStatus = otherReservations > 0 ? 'reserved' : 'open'
      }

      await db.restaurantTable.update({
        where: { id: reservation.tableId },
        data: { status: tableStatus },
      })
    }

    return NextResponse.json(reservation)
  } catch (error) {
    console.error('Error updating reservation:', error)
    return NextResponse.json({ error: 'Failed to update reservation' }, { status: 500 })
  }
}

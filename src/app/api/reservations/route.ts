import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// GET /api/reservations - List reservations
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status')
    const date = searchParams.get('date')
    const tableId = searchParams.get('tableId')
    const customerId = searchParams.get('customerId')

    const where: Record<string, unknown> = {}
    if (status) where.status = status
    if (tableId) where.tableId = tableId
    if (customerId) where.customerId = customerId
    if (date) {
      const start = new Date(date)
      start.setHours(0, 0, 0, 0)
      const end = new Date(date)
      end.setHours(23, 59, 59, 999)
      where.dateTime = { gte: start, lte: end }
    }

    const reservations = await db.reservation.findMany({
      where,
      orderBy: { dateTime: 'asc' },
      include: {
        table: true,
        customer: true,
      },
    })
    return NextResponse.json(reservations)
  } catch (error) {
    console.error('Error fetching reservations:', error)
    return NextResponse.json({ error: 'Failed to fetch reservations' }, { status: 500 })
  }
}

// POST /api/reservations - Create reservation
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const reservation = await db.reservation.create({
      data: {
        customerName: body.customerName,
        customerPhone: body.customerPhone || null,
        customerEmail: body.customerEmail || null,
        partySize: body.partySize,
        tableId: body.tableId || null,
        customerId: body.customerId || null,
        dateTime: new Date(body.dateTime),
        status: body.status || 'confirmed',
        notes: body.notes || null,
      },
      include: {
        table: true,
        customer: true,
      },
    })

    // Update table status to reserved if table assigned
    if (body.tableId) {
      await db.restaurantTable.update({
        where: { id: body.tableId },
        data: { status: 'reserved' },
      })
    }

    return NextResponse.json(reservation, { status: 201 })
  } catch (error) {
    console.error('Error creating reservation:', error)
    return NextResponse.json({ error: 'Failed to create reservation' }, { status: 500 })
  }
}

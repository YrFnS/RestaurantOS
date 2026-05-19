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

// GET /api/orders/[id] - Get single order detail
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const order = await db.order.findUnique({
      where: { id },
      include: {
        items: {
          include: {
            menuItem: true,
          },
        },
        table: true,
        employee: true,
        customer: true,
        payments: true,
      },
    })
    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 })
    }
    return NextResponse.json(order)
  } catch (error) {
    console.error('Error fetching order:', error)
    return NextResponse.json({ error: 'Failed to fetch order' }, { status: 500 })
  }
}

// PUT /api/orders/[id] - Update order status
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()

    const updateData: Record<string, unknown> = {}
    if (body.status !== undefined) updateData.status = body.status
    if (body.type !== undefined) updateData.type = body.type
    if (body.tableId !== undefined) updateData.tableId = body.tableId || null
    if (body.employeeId !== undefined) updateData.employeeId = body.employeeId || null
    if (body.customerId !== undefined) updateData.customerId = body.customerId || null
    if (body.taxRate !== undefined) updateData.taxRate = body.taxRate
    if (body.discountType !== undefined) updateData.discountType = body.discountType
    if (body.discountValue !== undefined) updateData.discountValue = body.discountValue
    if (body.discountLabel !== undefined) updateData.discountLabel = body.discountLabel
    if (body.tipAmount !== undefined) updateData.tipAmount = body.tipAmount
    if (body.serviceCharge !== undefined) updateData.serviceCharge = body.serviceCharge
    if (body.paymentStatus !== undefined) updateData.paymentStatus = body.paymentStatus
    if (body.paymentMethod !== undefined) updateData.paymentMethod = body.paymentMethod
    if (body.notes !== undefined) updateData.notes = body.notes

    // Set timestamps based on status
    if (body.status === 'fired') updateData.firedAt = new Date()
    if (body.status === 'completed') updateData.completedAt = new Date()

    // Recalculate totals if financial fields changed
    if (body.subtotal !== undefined) updateData.subtotal = body.subtotal
    if (body.taxAmount !== undefined) updateData.taxAmount = body.taxAmount
    if (body.total !== undefined) updateData.total = body.total

    const order = await db.order.update({
      where: { id },
      data: updateData,
      include: {
        items: { include: { menuItem: true } },
        table: true,
        employee: true,
        customer: true,
        payments: true,
      },
    })

    // Update table status when order is completed/cancelled
    if ((body.status === 'completed' || body.status === 'cancelled') && order.tableId) {
      const openOrdersCount = await db.order.count({
        where: {
          tableId: order.tableId,
          status: { notIn: ['completed', 'cancelled'] },
          id: { not: id },
        },
      })
      if (openOrdersCount === 0) {
        await db.restaurantTable.update({
          where: { id: order.tableId },
          data: { status: 'open' },
        })
      }
    }

    // Broadcast order update to KDS socket service (non-blocking)
    broadcastToKDS('order:updated', order)

    return NextResponse.json(order)
  } catch (error) {
    console.error('Error updating order:', error)
    return NextResponse.json({ error: 'Failed to update order' }, { status: 500 })
  }
}

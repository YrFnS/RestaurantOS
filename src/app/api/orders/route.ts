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

// GET /api/orders - List orders with items, table, employee
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status')
    const type = searchParams.get('type')
    const tableId = searchParams.get('tableId')
    const employeeId = searchParams.get('employeeId')
    const paymentStatus = searchParams.get('paymentStatus')
    const limit = parseInt(searchParams.get('limit') || '50')
    const offset = parseInt(searchParams.get('offset') || '0')

    const where: Record<string, unknown> = {}
    if (status) where.status = status
    if (type) where.type = type
    if (tableId) where.tableId = tableId
    if (employeeId) where.employeeId = employeeId
    if (paymentStatus) where.paymentStatus = paymentStatus

    const [orders, total] = await Promise.all([
      db.order.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: offset,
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
      }),
      db.order.count({ where }),
    ])

    return NextResponse.json({ orders, total })
  } catch (error) {
    console.error('Error fetching orders:', error)
    return NextResponse.json({ error: 'Failed to fetch orders' }, { status: 500 })
  }
}

// POST /api/orders - Create order
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    // Auto-increment orderNumber
    const lastOrder = await db.order.findFirst({
      orderBy: { orderNumber: 'desc' },
      select: { orderNumber: true },
    })
    const orderNumber = (lastOrder?.orderNumber ?? 0) + 1

    // Calculate financials
    const subtotal = (body.items as Array<{ unitPrice: number; quantity: number }>)?.reduce(
      (sum, item) => sum + item.unitPrice * item.quantity,
      0
    ) ?? 0

    const taxRate = body.taxRate ?? 0.1
    const taxAmount = subtotal * taxRate
    const discountValue = body.discountValue ?? 0
    const tipAmount = body.tipAmount ?? 0
    const serviceCharge = body.serviceCharge ?? 0
    const total = subtotal + taxAmount - discountValue + tipAmount + serviceCharge

    const order = await db.order.create({
      data: {
        orderNumber,
        type: body.type || 'dine_in',
        status: body.status || 'pending',
        tableId: body.tableId || null,
        customerId: body.customerId || null,
        employeeId: body.employeeId || null,
        subtotal,
        taxRate,
        taxAmount,
        discountType: body.discountType || null,
        discountValue,
        discountLabel: body.discountLabel || null,
        tipAmount,
        serviceCharge,
        total,
        paymentStatus: body.paymentStatus || 'unpaid',
        paymentMethod: body.paymentMethod || null,
        notes: body.notes || null,
        items: {
          create: (body.items as Array<{
            menuItemId: string
            quantity?: number
            unitPrice: number
            modifiers?: string
            notes?: string
            seatNumber?: number
            status?: string
            hold?: boolean
            station?: string
          }>)?.map((item) => ({
            menuItemId: item.menuItemId,
            quantity: item.quantity ?? 1,
            unitPrice: item.unitPrice,
            modifiers: item.modifiers || null,
            notes: item.notes || null,
            seatNumber: item.seatNumber || null,
            status: item.status || 'pending',
            hold: item.hold ?? false,
            station: item.station || null,
          })) ?? [],
        },
      },
      include: {
        items: { include: { menuItem: true } },
        table: true,
        employee: true,
        customer: true,
        payments: true,
      },
    })

    // Update table status to occupied if dine-in
    if (body.tableId && (body.type === 'dine_in' || !body.type)) {
      await db.restaurantTable.update({
        where: { id: body.tableId },
        data: { status: 'occupied' },
      })
    }

    // Broadcast new order to KDS socket service (non-blocking)
    broadcastToKDS('order:new', order)

    return NextResponse.json(order, { status: 201 })
  } catch (error) {
    console.error('Error creating order:', error)
    return NextResponse.json({ error: 'Failed to create order' }, { status: 500 })
  }
}

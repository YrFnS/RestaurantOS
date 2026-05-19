import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// GET /api/inventory/purchase-orders - List purchase orders
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status')
    const supplier = searchParams.get('supplier')

    const where: Record<string, unknown> = {}
    if (status) where.status = status
    if (supplier) where.supplier = supplier

    const purchaseOrders = await db.purchaseOrder.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        items: {
          include: { ingredient: true },
        },
      },
    })
    return NextResponse.json(purchaseOrders)
  } catch (error) {
    console.error('Error fetching purchase orders:', error)
    return NextResponse.json({ error: 'Failed to fetch purchase orders' }, { status: 500 })
  }
}

// POST /api/inventory/purchase-orders - Create purchase order
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    const items = (body.items as Array<{
      ingredientId: string
      quantity: number
      unitCost: number
    }>) ?? []

    const total = items.reduce((sum, item) => sum + item.quantity * item.unitCost, 0)

    const purchaseOrder = await db.purchaseOrder.create({
      data: {
        supplier: body.supplier,
        status: body.status || 'draft',
        total,
        notes: body.notes || null,
        items: {
          create: items.map((item) => ({
            ingredientId: item.ingredientId,
            quantity: item.quantity,
            unitCost: item.unitCost,
          })),
        },
      },
      include: {
        items: { include: { ingredient: true } },
      },
    })
    return NextResponse.json(purchaseOrder, { status: 201 })
  } catch (error) {
    console.error('Error creating purchase order:', error)
    return NextResponse.json({ error: 'Failed to create purchase order' }, { status: 500 })
  }
}

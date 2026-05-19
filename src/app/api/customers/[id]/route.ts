import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// GET /api/customers/[id] - Get single customer
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const customer = await db.customer.findUnique({
      where: { id },
      include: {
        orders: {
          orderBy: { createdAt: 'desc' },
          take: 10,
          include: {
            items: { include: { menuItem: true } },
          },
        },
        reservations: {
          orderBy: { dateTime: 'desc' },
          take: 5,
          include: { table: true },
        },
      },
    })
    if (!customer) {
      return NextResponse.json({ error: 'Customer not found' }, { status: 404 })
    }
    return NextResponse.json(customer)
  } catch (error) {
    console.error('Error fetching customer:', error)
    return NextResponse.json({ error: 'Failed to fetch customer' }, { status: 500 })
  }
}

// PUT /api/customers/[id] - Update customer (loyalty points etc.)
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()

    const updateData: Record<string, unknown> = {}
    if (body.name !== undefined) updateData.name = body.name
    if (body.phone !== undefined) updateData.phone = body.phone
    if (body.email !== undefined) updateData.email = body.email
    if (body.loyaltyPoints !== undefined) updateData.loyaltyPoints = body.loyaltyPoints
    if (body.totalSpent !== undefined) updateData.totalSpent = body.totalSpent
    if (body.visits !== undefined) updateData.visits = body.visits

    const customer = await db.customer.update({
      where: { id },
      data: updateData,
    })
    return NextResponse.json(customer)
  } catch (error) {
    console.error('Error updating customer:', error)
    return NextResponse.json({ error: 'Failed to update customer' }, { status: 500 })
  }
}

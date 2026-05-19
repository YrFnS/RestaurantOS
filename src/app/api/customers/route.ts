import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// GET /api/customers - List customers
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const search = searchParams.get('search')
    const limit = parseInt(searchParams.get('limit') || '50')
    const offset = parseInt(searchParams.get('offset') || '0')

    const where: Record<string, unknown> = {}
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { phone: { contains: search } },
        { email: { contains: search } },
      ]
    }

    const [customers, total] = await Promise.all([
      db.customer.findMany({
        where,
        orderBy: { name: 'asc' },
        take: limit,
        skip: offset,
        include: {
          _count: { select: { orders: true, reservations: true } },
        },
      }),
      db.customer.count({ where }),
    ])

    return NextResponse.json({ customers, total })
  } catch (error) {
    console.error('Error fetching customers:', error)
    return NextResponse.json({ error: 'Failed to fetch customers' }, { status: 500 })
  }
}

// POST /api/customers - Create customer
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const customer = await db.customer.create({
      data: {
        name: body.name,
        phone: body.phone || null,
        email: body.email || null,
        loyaltyPoints: body.loyaltyPoints ?? 0,
        totalSpent: body.totalSpent ?? 0,
        visits: body.visits ?? 0,
      },
    })
    return NextResponse.json(customer, { status: 201 })
  } catch (error) {
    console.error('Error creating customer:', error)
    return NextResponse.json({ error: 'Failed to create customer' }, { status: 500 })
  }
}

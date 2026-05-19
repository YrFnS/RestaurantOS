import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// GET /api/tables - List all tables
export async function GET() {
  try {
    const tables = await db.restaurantTable.findMany({
      orderBy: { number: 'asc' },
      include: {
        orders: {
          where: { status: { notIn: ['completed', 'cancelled'] } },
          include: {
            items: { include: { menuItem: true } },
            employee: true,
          },
        },
        reservations: {
          where: { status: { in: ['confirmed'] } },
          orderBy: { dateTime: 'asc' },
          take: 1,
        },
      },
    })
    return NextResponse.json(tables)
  } catch (error) {
    console.error('Error fetching tables:', error)
    return NextResponse.json({ error: 'Failed to fetch tables' }, { status: 500 })
  }
}

// POST /api/tables - Create table
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const table = await db.restaurantTable.create({
      data: {
        number: body.number,
        capacity: body.capacity ?? 4,
        shape: body.shape || 'round',
        x: body.x ?? 0,
        y: body.y ?? 0,
        width: body.width ?? 80,
        height: body.height ?? 80,
        status: body.status || 'open',
        section: body.section || null,
        mergedWith: body.mergedWith || null,
      },
    })
    return NextResponse.json(table, { status: 201 })
  } catch (error) {
    console.error('Error creating table:', error)
    return NextResponse.json({ error: 'Failed to create table' }, { status: 500 })
  }
}
